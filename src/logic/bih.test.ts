import { describe, expect, it } from 'vitest';
import { bihRecenica, KRAJEVI, stanjeMjesta } from './bih';
import { napraviPrognozu, type Uslovi } from './test-pomoc';
import type { Prognoza } from '../tipovi';

const SAD = '2026-12-06T19:00'; // poslije 14h → gleda se sutra (7.12., nedjelja je 6.)

/** Prognoza za mjesto: u(dan, sat) daje uslove; dan 0 = danas. */
const prog = (u: (d: number, h: number) => Partial<Uslovi>): Prognoza =>
  napraviPrognozu({ sada: SAD, dani: Array.from({ length: 7 }, (_, d) => ({ uslovi: (h: number) => u(d, h) })) });

const suncano = (): Partial<Uslovi> => ({ oblaci: 10, kisaMm: 0, kod: 0 });
const kisa = (): Partial<Uslovi> => ({ oblaci: 100, kisaMm: 1, kod: 63 });

/** Sva mjesta isto, osim onih koje navede `posebno`. */
function bih(sve: (d: number, h: number) => Partial<Uslovi>, posebno: Record<string, (d: number, h: number) => Partial<Uslovi>> = {}) {
  const po = new Map<string, Prognoza>();
  for (const k of KRAJEVI) for (const m of k.mjesta) po.set(m, prog(posebno[m] ?? sve));
  return po;
}

describe('stanjeMjesta', () => {
  it('snijeg, kiša, suho, sunčano', () => {
    expect(stanjeMjesta(prog(() => ({ kod: 73, kisaMm: 0.5, oblaci: 100 })), '2026-12-07')).toBe('snijeg');
    expect(stanjeMjesta(prog(kisa), '2026-12-07')).toBe('kisa');
    expect(stanjeMjesta(prog(() => ({ oblaci: 80, kisaMm: 0 })), '2026-12-07')).toBe('suho');
    expect(stanjeMjesta(prog(suncano), '2026-12-07')).toBe('suncano');
  });
});

describe('bihRecenica', () => {
  it('svuda isto', () => {
    expect(bihRecenica(bih(suncano), SAD)).toBe('Sutra sunčano u cijeloj BiH.');
  });

  it('kiša na sjeveru i u centru, sunčano u Hercegovini', () => {
    const po = bih(kisa, { Mostar: suncano, Trebinje: suncano });
    expect(bihRecenica(po, SAD)).toMatch(/^Sutra kiša na sjeveru i u centralnoj Bosni, sunčano u Hercegovini\./);
  });

  it('hladno jutro', () => {
    const po = bih(() => ({ ...suncano(), temp: 2 }), { Bihać: (_d, h) => ({ ...suncano(), temp: h < 8 ? -7 : 3 }) });
    expect(bihRecenica(po, SAD)).toBe('Sutra sunčano u cijeloj BiH. Jutro hladno, do −7° na sjeveru.');
  });

  it('promjena: od srijede kiša', () => {
    // dan 0 = 6.12. (nedjelja), 1 = ponedjeljak, 2 = utorak, 3 = srijeda
    const po = bih((d) => (d >= 3 ? kisa() : suncano()));
    expect(bihRecenica(po, SAD)).toBe('Sutra sunčano u cijeloj BiH. Od srijede kiša.');
  });

  it('prije 14h gleda ostatak danas; promjena sutra', () => {
    const po = bih((d) => (d === 0 ? kisa() : suncano()));
    expect(bihRecenica(po, '2026-12-06T09:30')).toBe('Danas kiša u cijeloj BiH. Od sutra suho.');
  });

  it('bez svih krajeva: ništa', () => {
    const po = bih(suncano);
    po.delete('Mostar');
    po.delete('Trebinje');
    expect(bihRecenica(po, SAD)).toBeNull();
  });
});
