import { jeSnijeg } from './kodovi';
import type { Prognoza } from '../tipovi';

/*
 * Jedna rečenica za cijelu BiH, kao urednička najava:
 * "Sutra kiša na sjeveru i u centralnoj Bosni, sunčano u Hercegovini. Od srijede suho."
 *
 * Tri kraja, po dva-tri mjesta. Kraj ima stanje koje ima bar pola njegovih mjesta
 * (od težeg prema lakšem: snijeg, kiša, suho, sunčano). Do 14h gleda ostatak danas,
 * poslije sutra (od 7 do 21h). Ako se vrijeme okreće u naredna 4 dana, kaže od kad.
 */

export type Kraj = 'sjever' | 'centar' | 'hercegovina';
export type Stanje = 'snijeg' | 'kisa' | 'suho' | 'suncano';

export const KRAJEVI: { kraj: Kraj; u: string; mjesta: string[] }[] = [
  { kraj: 'sjever', u: 'na sjeveru', mjesta: ['Bihać', 'Banja Luka', 'Tuzla'] },
  { kraj: 'centar', u: 'u centralnoj Bosni', mjesta: ['Zenica', 'Sarajevo'] },
  { kraj: 'hercegovina', u: 'u Hercegovini', mjesta: ['Mostar', 'Trebinje'] },
];

const RED: Stanje[] = ['snijeg', 'kisa', 'suho', 'suncano'];
const OPIS: Record<Stanje, string> = { snijeg: 'snijeg', kisa: 'kiša', suho: 'suho', suncano: 'sunčano' };
const DANI_GEN = ['nedjelje', 'ponedjeljka', 'utorka', 'srijede', 'četvrtka', 'petka', 'subote'];

const OD_SATA = 7;
const DO_SATA = 21;
/** Danas se gleda do 14h, poslije sutra. */
const DANAS_DO = 14;

/** Stanje jednog mjesta za dan (od `od` sata do 21h); null bez podataka. */
export function stanjeMjesta(p: Prognoza, datum: string, od = OD_SATA): Stanje | null {
  const sati = p.sati.filter((s) => s.datum === datum && s.sat >= od && s.sat <= DO_SATA);
  if (!sati.length) return null;
  const snijegCm = sati.reduce((a, s) => a + (s.snijegCm ?? 0), 0);
  const snjezniSati = sati.filter((s) => jeSnijeg(s.kod) && s.kisaMm >= 0.2).length;
  if (snijegCm >= 1 || snjezniSati >= 2) return 'snijeg';
  const mm = sati.reduce((a, s) => a + s.kisaMm, 0);
  const kisniSati = sati.filter((s) => s.kisaMm >= 0.3).length;
  if (mm >= 2 || kisniSati >= 3) return 'kisa';
  const oblaci = sati.reduce((a, s) => a + s.oblaci, 0) / sati.length;
  return oblaci < 40 ? 'suncano' : 'suho';
}

/** Stanje kraja: najteže stanje koje ima bar pola mjesta. */
function stanjeKraja(stanja: Stanje[]): Stanje | null {
  if (!stanja.length) return null;
  for (const st of RED) {
    // "Bar pola" kumulativno: kiša računa i snijeg, suho računa i kišu.
    const teze = stanja.filter((x) => RED.indexOf(x) <= RED.indexOf(st)).length;
    if (teze * 2 >= stanja.length) return st;
  }
  return stanja[stanja.length - 1]!;
}

const mokro = (s: Stanje): boolean => s === 'kisa' || s === 'snijeg';

/** Stanja krajeva za dan. */
function krajevi(po: Map<string, Prognoza>, datum: string, od: number): Map<Kraj, Stanje> {
  const r = new Map<Kraj, Stanje>();
  for (const k of KRAJEVI) {
    const st = k.mjesta.map((m) => po.get(m)).flatMap((p) => {
      const x = p ? stanjeMjesta(p, datum, od) : null;
      return x ? [x] : [];
    });
    const s = stanjeKraja(st);
    if (s) r.set(k.kraj, s);
  }
  return r;
}

const dodajDan = (datum: string, n: number): string => new Date(Date.parse(`${datum}T12:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
const spoji = (dijelovi: string[]): string =>
  dijelovi.length <= 1 ? (dijelovi[0] ?? '') : `${dijelovi.slice(0, -1).join(', ')} i ${dijelovi[dijelovi.length - 1]}`;

/**
 * @param po prognoze po imenu mjesta (Bihać, Banja Luka, Tuzla, Zenica, Sarajevo, Mostar, Trebinje)
 * @param sad lokalno vrijeme, "2026-12-06T19:40"
 */
export function bihRecenica(po: Map<string, Prognoza>, sad: string): string | null {
  const danas = sad.slice(0, 10);
  const satSad = Number(sad.slice(11, 13));
  const zaDanas = satSad < DANAS_DO;
  const datum = zaDanas ? danas : dodajDan(danas, 1);
  const stanja = krajevi(po, datum, zaDanas ? Math.max(OD_SATA, satSad) : OD_SATA);
  if (stanja.size < KRAJEVI.length) return null;

  // Grupe po stanju, od težeg prema lakšem.
  const grupe = RED.map((st) => ({ st, u: KRAJEVI.filter((k) => stanja.get(k.kraj) === st).map((k) => k.u) })).filter((g) => g.u.length);
  const Dan = zaDanas ? 'Danas' : 'Sutra';
  let tekst =
    grupe.length === 1
      ? `${Dan} ${OPIS[grupe[0]!.st]} u cijeloj BiH.`
      : `${Dan} ${grupe.map((g) => `${OPIS[g.st]} ${spoji(g.u)}`).join(', ')}.`;

  // Hladno jutro ili vruć dan, najekstremnije mjesto.
  let najhladnije: { t: number; kraj: string } | null = null;
  let najtoplije: { t: number; kraj: string } | null = null;
  for (const k of KRAJEVI) {
    for (const m of k.mjesta) {
      const d = po.get(m)?.dani.find((x) => x.datum === datum);
      if (!d) continue;
      if (!najhladnije || d.tMin < najhladnije.t) najhladnije = { t: d.tMin, kraj: k.u };
      if (!najtoplije || d.tMax > najtoplije.t) najtoplije = { t: d.tMax, kraj: k.u };
    }
  }
  const st = (t: number): string => `${Math.round(t)}°`.replace('-', '−');
  if (najhladnije && najhladnije.t <= -3) tekst += ` Jutro hladno, do ${st(najhladnije.t)} ${najhladnije.kraj}.`;
  else if (najtoplije && najtoplije.t >= 32) tekst += ` Vruće, do ${st(najtoplije.t)} ${najtoplije.kraj}.`;

  // Promjena u naredna 4 dana: BiH je "mokra" kad pada u bar dva kraja.
  const mokroDana = (m: Map<Kraj, Stanje>): boolean => [...m.values()].filter(mokro).length >= 2;
  const sada = mokroDana(stanja);
  for (let n = 1; n <= 4; n++) {
    const d = dodajDan(datum, n);
    const m = krajevi(po, d, OD_SATA);
    if (m.size < KRAJEVI.length) break;
    if (mokroDana(m) !== sada) {
      const kad = d === dodajDan(danas, 1) ? 'sutra' : DANI_GEN[new Date(`${d}T12:00:00Z`).getUTCDay()]!;
      const snijeg = [...m.values()].filter((x) => x === 'snijeg').length >= 2;
      tekst += ` Od ${kad} ${sada ? 'suho' : snijeg ? 'snijeg' : 'kiša'}.`;
      break;
    }
  }
  return tekst;
}
