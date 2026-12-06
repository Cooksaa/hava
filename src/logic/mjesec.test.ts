import { describe, expect, it } from 'vitest';
import { faza, izlazakZalazak, mjesecRecenica } from './mjesec';

const MOSTAR = { lat: 43.3438, lon: 17.8078 };
const sat = (ms: number): string => new Date(ms + 3600e3).toISOString().slice(11, 16);
const minuta = (a: number, hhmm: string, dan: string): number => Math.abs(a - Date.parse(`${dan}T${hhmm}:00+01:00`)) / 60_000;

describe('faza', () => {
  it('pun mjesec 15.12.2024. i mlađak 1.12.2024.', () => {
    expect(faza(Date.UTC(2024, 11, 15, 9, 2)).ime).toBe('pun');
    expect(faza(Date.UTC(2024, 11, 1, 6, 21)).ime).toBe('mlađak');
    expect(faza(Date.UTC(2024, 11, 8, 15, 27)).ime).toBe('prva četvrt');
  });
});

describe('izlazak i zalazak', () => {
  // Referenca: Weather&Radar za Mostar, 6.12.2026: izlazi 04:41, zalazi 14:08, opada.
  it('Mostar 6.12.2026. u par minuta', () => {
    const od = Date.parse('2026-12-06T00:00:00+01:00');
    const r = izlazakZalazak(od, MOSTAR.lat, MOSTAR.lon);
    expect(minuta(r.izlazi!, '04:41', '2026-12-06')).toBeLessThan(8);
    expect(minuta(r.zalazi!, '14:08', '2026-12-06')).toBeLessThan(8);
    expect(faza(od + 12 * 3600e3).ime).toBe('opada');
  });

  it('rečenica, zaokruženo na 5 minuta', () => {
    const od = Date.parse('2026-12-06T00:00:00+01:00');
    expect(mjesecRecenica(od + 12 * 3600e3, od, MOSTAR.lat, MOSTAR.lon, sat)).toBe('Mjesec opada (10 %), izlazi oko 04:45, zalazi oko 14:15.');
  });
});
