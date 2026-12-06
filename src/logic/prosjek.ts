import type { Dan } from '../tipovi';

/*
 * "Toplije nego obično za početak decembra."
 *
 * "Obično" je prosjek modela za to mjesto u zadnjih 5 godina (Open-Meteo historical
 * forecast API, 2021–2025), ±7 dana oko datuma. Ne uzima se ERA5 (30 godina): u kotlinama
 * je pretopao (Sarajevo početkom decembra +2,5° prema stanici), pa bi Hava u Sarajevu stalno
 * govorila "hladnije nego obično". Prosjek iz istih modela kao prognoza ima istu grešku,
 * pa se ona u razlici poništi.
 */

export interface Prosjek {
  /** "MM-DD" → prosječni dnevni maksimum i minimum */
  max: Record<string, number>;
  min: Record<string, number>;
}

/** Razlika od ove (prosjek max i min dana) se pominje. */
const PRAG = 3;
const PROZOR = 7;

const MJESECI = ['januara', 'februara', 'marta', 'aprila', 'maja', 'juna', 'jula', 'augusta', 'septembra', 'oktobra', 'novembra', 'decembra'];

/** Iz dnevnih podataka za više godina: prosjek po danu u godini, ±7 dana. */
export function izracunajProsjek(dani: string[], tMax: (number | null)[], tMin: (number | null)[]): Prosjek {
  // Dan u godini preko prestupne godine, da 29.2. ima svoje mjesto.
  const indeks = (datum: string): number => {
    const d = new Date(`2024-${datum.slice(5, 10)}T00:00:00Z`);
    return Math.round((d.getTime() - Date.UTC(2024, 0, 1)) / 86_400_000);
  };
  const sumMax = new Array<number>(366).fill(0);
  const sumMin = new Array<number>(366).fill(0);
  const n = new Array<number>(366).fill(0);
  dani.forEach((datum, i) => {
    const a = tMax[i];
    const b = tMin[i];
    if (a == null || b == null) return;
    const centar = indeks(datum);
    for (let k = -PROZOR; k <= PROZOR; k++) {
      const j = (centar + k + 366) % 366;
      sumMax[j]! += a;
      sumMin[j]! += b;
      n[j]!++;
    }
  });
  const max: Record<string, number> = {};
  const min: Record<string, number> = {};
  for (let j = 0; j < 366; j++) {
    if (!n[j]) continue;
    const kljuc = new Date(Date.UTC(2024, 0, 1) + j * 86_400_000).toISOString().slice(5, 10);
    max[kljuc] = Math.round((sumMax[j]! / n[j]!) * 10) / 10;
    min[kljuc] = Math.round((sumMin[j]! / n[j]!) * 10) / 10;
  }
  return { max, min };
}

/** "početak decembra", "sredinu marta", "kraj jula" */
function dioMjeseca(datum: string): string {
  const dan = Number(datum.slice(8, 10));
  const mj = MJESECI[Number(datum.slice(5, 7)) - 1]!;
  return `${dan <= 10 ? 'početak' : dan <= 20 ? 'sredinu' : 'kraj'} ${mj}`;
}

/** Razlika dana od prosjeka, °C (prosjek odstupanja max i min); null bez prosjeka za taj datum. */
export function odstupanje(dan: Dan, p: Prosjek): number | null {
  const k = dan.datum.slice(5, 10);
  const nMax = p.max[k];
  const nMin = p.min[k];
  if (nMax == null || nMin == null) return null;
  return (dan.tMax - nMax + (dan.tMin - nMin)) / 2;
}

/** "Toplije nego obično za početak decembra." ili null kad je blizu prosjeka. */
export function prosjekRecenica(dan: Dan, p: Prosjek | null): string | null {
  if (!p) return null;
  const r = odstupanje(dan, p);
  if (r == null || Math.abs(r) < PRAG) return null;
  const koliko = Math.round(Math.abs(r));
  const kako = r > 0 ? 'toplije' : 'hladnije';
  return `${koliko >= 6 ? `Dosta ${kako}` : kako.charAt(0).toUpperCase() + kako.slice(1)} nego obično za ${dioMjeseca(dan.datum)}.`;
}
