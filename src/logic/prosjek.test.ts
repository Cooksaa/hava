import { describe, expect, it } from 'vitest';
import { izracunajProsjek, odstupanje, prosjekRecenica } from './prosjek';
import type { Dan } from '../tipovi';

function godine(max: (datum: string) => number, min: (datum: string) => number) {
  const dani: string[] = [];
  for (let t = Date.UTC(2021, 0, 1); t <= Date.UTC(2025, 11, 31); t += 86_400_000) dani.push(new Date(t).toISOString().slice(0, 10));
  return { dani, tMax: dani.map(max), tMin: dani.map(min) };
}

const dan = (datum: string, tMax: number, tMin: number): Dan => ({
  datum,
  kod: 3,
  tMax,
  tMin,
  kisaVjerMax: 0,
  kisaMm: 0,
  vjetarMax: 10,
  izlazak: `${datum}T07:00`,
  zalazak: `${datum}T16:15`,
});

describe('izracunajProsjek', () => {
  it('prosjek po danu u godini, i za 29. februar', () => {
    const g = godine(() => 10, () => 2);
    const p = izracunajProsjek(g.dani, g.tMax, g.tMin);
    expect(p.max['12-06']).toBe(10);
    expect(p.min['02-29']).toBe(2);
    expect(Object.keys(p.max)).toHaveLength(366);
  });

  it('prozor ±7 dana izglađuje jedan vruć dan', () => {
    const g = godine((d) => (d.endsWith('12-06') ? 25 : 10), () => 0);
    const p = izracunajProsjek(g.dani, g.tMax, g.tMin);
    expect(p.max['12-06']).toBe(11); // 15 dana, jedan +15 → +1
  });

  it('rupe (null) se preskaču', () => {
    const p = izracunajProsjek(['2024-12-06', '2025-12-06'], [null, 8], [null, 1]);
    expect(p.max['12-06']).toBe(8);
  });
});

describe('prosjekRecenica', () => {
  const g = godine(() => 7, () => 0);
  const p = izracunajProsjek(g.dani, g.tMax, g.tMin);

  it('blizu prosjeka: ništa', () => {
    expect(prosjekRecenica(dan('2026-12-06', 8, 1), p)).toBeNull();
    expect(prosjekRecenica(dan('2026-12-06', 8, 1), null)).toBeNull();
  });

  it('toplije i hladnije, dio mjeseca', () => {
    expect(prosjekRecenica(dan('2026-12-06', 12, 4), p)).toBe('Toplije nego obično za početak decembra.');
    expect(prosjekRecenica(dan('2026-12-15', 2, -5), p)).toBe('Hladnije nego obično za sredinu decembra.');
    expect(prosjekRecenica(dan('2026-12-28', -3, -10), p)).toBe('Dosta hladnije nego obično za kraj decembra.');
    expect(odstupanje(dan('2026-12-06', 12, 4), p)).toBe(4.5);
  });
});
