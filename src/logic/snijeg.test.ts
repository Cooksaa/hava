import { describe, expect, it } from 'vitest';
import { dobaDana, sigurnostSnijega, snijeg, snijegSaSigurnoscu } from './snijeg';
import type { Sat } from '../tipovi';

/** 48 sati od 6.12. 00h; cm(datum, sat) daje snijeg u tom satu. */
function sati(cm: (dan: number, sat: number) => number): Sat[] {
  const out: Sat[] = [];
  for (const [d, datum] of ['2026-12-06', '2026-12-07'].entries()) {
    for (let s = 0; s < 24; s++) {
      out.push({
        vrijeme: `${datum}T${String(s).padStart(2, '0')}:00`,
        datum,
        sat: s,
        temp: -1,
        vlaga: 90,
        kisaVjer: 0,
        kisaMm: 0,
        snijegCm: cm(d, s),
        kod: 71,
        oblaci: 100,
        vjetar: 5,
        udari: 10,
        dan: s >= 7 && s < 16,
      });
    }
  }
  return out;
}

describe('dobaDana', () => {
  it('večeras, noćas, sutra', () => {
    expect(dobaDana('2026-12-06T20:00', '2026-12-06T15:10')).toBe('večeras');
    expect(dobaDana('2026-12-07T02:00', '2026-12-06T21:00')).toBe('noćas');
    expect(dobaDana('2026-12-07T09:00', '2026-12-06T21:00')).toBe('sutra');
    expect(dobaDana('2026-12-06T09:00', '2026-12-06T07:30')).toBe('jutros');
    expect(dobaDana('2026-12-06T14:00', '2026-12-06T07:30')).toBe('danas');
  });
});

describe('snijeg', () => {
  it('nema snijega', () => {
    expect(snijeg(sati(() => 0), '2026-12-06T10:00')).toBeNull();
  });

  it('noćas od 2h do 9h, zbir', () => {
    const r = snijeg(sati((d, s) => (d === 1 && s >= 2 && s < 9 ? 1.2 : 0)), '2026-12-06T21:15');
    expect(r).toMatchObject({ pada: false, od: '2026-12-07T02:00', do: '2026-12-07T09:00', cm: 8.4 });
    expect(r?.recenica).toBe('Snijeg noćas od 2h do 9h, napada ~8 cm.');
  });

  it('preko ponoći: do sutra u 8h', () => {
    const r = snijeg(sati((d, s) => ((d === 0 && s >= 20) || (d === 1 && s < 8) ? 1 : 0)), '2026-12-06T15:00');
    expect(r?.recenica).toBe('Snijeg večeras od 20h do sutra u 8h, napada ~12 cm.');
  });

  it('pada sad, staje kasnije', () => {
    const r = snijeg(sati((d, s) => (d === 0 && s >= 10 && s < 18 ? 0.5 : 0)), '2026-12-06T12:20');
    expect(r?.recenica).toBe('Pada snijeg, do 18h još ~3 cm.');
  });

  it('rupa od sat ne prekida snijeg', () => {
    const r = snijeg(sati((d, s) => (d === 0 && (s === 14 || s === 15 || s === 17) ? 1 : 0)), '2026-12-06T10:00');
    expect(r).toMatchObject({ cm: 3, do: '2026-12-06T18:00' });
  });

  it('malo snijega', () => {
    expect(snijeg(sati((d, s) => (d === 0 && s === 20 ? 0.4 : 0)), '2026-12-06T10:00')?.recenica).toBe('Malo snijega večeras od 20h.');
  });

  it('tragovi se ne pominju; stara prognoza bez snijegCm', () => {
    expect(snijeg(sati((_d, s) => (s === 5 ? 0.1 : 0)), '2026-12-06T00:00')).toBeNull();
    const bez = sati(() => 0).map(({ snijegCm: _, ...s }) => s);
    expect(snijeg(bez, '2026-12-06T10:00')).toBeNull();
  });
});

describe('sigurnost iz ansambla', () => {
  const s = snijeg(sati((d, h) => (d === 1 && h >= 2 && h < 9 ? 1.2 : 0)), '2026-12-06T21:15')!;
  const vrijeme = sati(() => 0).map((x) => x.vrijeme);
  const clan = (cm: number) => vrijeme.map((v) => (v === '2026-12-07T04:00' ? cm : 0));

  it('broji verzije koje daju bar 1 cm u istom periodu', () => {
    const svi = { sati: vrijeme, clanovi: Array.from({ length: 40 }, () => clan(5)) };
    expect(sigurnostSnijega(s, svi)).toBe('skoro sigurno');
    const pola = { sati: vrijeme, clanovi: Array.from({ length: 40 }, (_, i) => clan(i < 24 ? 3 : 0)) };
    expect(sigurnostSnijega(s, pola)).toBe('vjerovatno');
    const malo = { sati: vrijeme, clanovi: Array.from({ length: 40 }, (_, i) => clan(i < 8 ? 3 : 0.5)) };
    expect(snijegSaSigurnoscu(s, malo)).toBe('Snijeg noćas od 2h do 9h, napada ~8 cm. Nesigurno.');
  });

  it('bez ansambla ili van perioda: samo rečenica', () => {
    expect(snijegSaSigurnoscu(s, null)).toBe('Snijeg noćas od 2h do 9h, napada ~8 cm.');
    expect(sigurnostSnijega(s, { sati: ['2026-12-01T00:00'], clanovi: [[5]] })).toBeNull();
  });
});
