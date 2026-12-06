import { describe, expect, it } from 'vitest';
import { naslovSata, satDetalji } from './sati';
import type { Sat } from '../tipovi';

const sat = (vrijeme: string, dodatno: Partial<Sat> = {}): Sat => ({
  vrijeme,
  datum: vrijeme.slice(0, 10),
  sat: Number(vrijeme.slice(11, 13)),
  temp: 7.6,
  osjecaj: 4.2,
  vlaga: 55,
  kisaVjer: 10,
  kisaMm: 0,
  kod: 1,
  oblaci: 20,
  vjetar: 18,
  udari: 36,
  smjer: 40,
  dan: true,
  ...dodatno,
});

describe('naslovSata', () => {
  it('sad, danas, sutra, dan u sedmici', () => {
    expect(naslovSata(sat('2026-12-06T19:00'), true, '2026-12-06')).toBe('Sad');
    expect(naslovSata(sat('2026-12-06T22:00'), false, '2026-12-06')).toBe('Danas u 22h');
    expect(naslovSata(sat('2026-12-07T09:00'), false, '2026-12-06')).toBe('Sutra u 9h');
    expect(naslovSata(sat('2026-12-08T09:00'), false, '2026-12-06')).toMatch(/ u 9h$/);
  });
});

describe('satDetalji', () => {
  it('činjenice: osjećaj, vjetar s udarima, kiša, snijeg samo kad pada', () => {
    const suho = satDetalji(sat('2026-12-06T22:00'), 43.34, 17.81).html;
    expect(suho).toContain('Osjećaj');
    // Mostar (jadranski kraj), 40° → bura
    expect(suho).toContain('18 km/h, sjeveroistočni (bura)');
    expect(suho).toContain('do 36 km/h, umjereni');
    expect(suho).toContain('<dd class="broj">ne</dd>');
    expect(suho).not.toContain('Snijeg');
    const snijeg = satDetalji(sat('2026-12-06T22:00', { kisaMm: 1.24, kisaVjer: 80, snijegCm: 1.5, kod: 73 }), 43.86, 18.41).html;
    expect(snijeg).toContain('1,2 mm, 80 %');
    expect(snijeg).toContain('1,5 cm');
    // Sarajevo: nema bure, samo strana
    expect(snijeg).toContain('18 km/h, sjeveroistočni</dd>');
  });
});
