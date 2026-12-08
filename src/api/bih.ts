import { KRAJEVI } from '../logic/bih';
import { MJESTA } from '../mjesta';
import type { Prognoza } from '../tipovi';
import { dohvatiPrognoze } from './openMeteo';

/*
 * Prognoze za 7 mjesta po krajevima BiH (logic/bih.ts), jedan upit na 5 dana
 * (sutra + promjena u naredna 4 dana). Koriste ga aplikacija, pitanja i server.
 */

export async function dohvatiBih(signal?: AbortSignal): Promise<Map<string, Prognoza>> {
  const mjesta = KRAJEVI.flatMap((k) => k.mjesta).flatMap((ime) => MJESTA.filter((m) => m.ime === ime));
  const p = await dohvatiPrognoze(mjesta, signal, 5);
  return new Map(mjesta.map((m, i) => [m.ime, p[i]!]));
}
