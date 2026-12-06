import type { Ansambl } from '../logic/snijeg';
import type { Mjesto } from '../tipovi';

/*
 * Ansambl: 40 verzija iste prognoze (DWD ICON-EU-EPS, ~6,5 km, 5 dana) preko Open-Meteo.
 * Koliko se verzija slaže = koliko je prognoza sigurna. Za sada samo za snijeg, pa se
 * traži od novembra do aprila (~35 KB), najviše jednom na sat.
 */

const ADRESA = 'https://ensemble-api.open-meteo.com/v1/ensemble';
const VRIJEDI_MS = 60 * 60 * 1000;

let zadnje: { kljuc: string; kad: number; ansambl: Ansambl } | null = null;

export const sezonaSnijega = (sad = new Date()): boolean => {
  const m = sad.getMonth();
  return m >= 10 || m <= 3;
};

export async function dohvatiAnsambl(m: Mjesto, signal?: AbortSignal): Promise<Ansambl | null> {
  if (!sezonaSnijega()) return null;
  const kljuc = `${m.lat.toFixed(2)},${m.lon.toFixed(2)}`;
  if (zadnje && zadnje.kljuc === kljuc && Date.now() - zadnje.kad < VRIJEDI_MS) return zadnje.ansambl;
  const p = new URLSearchParams({
    latitude: m.lat.toFixed(4),
    longitude: m.lon.toFixed(4),
    hourly: 'snowfall',
    models: 'icon_eu_eps',
    forecast_days: '3',
    timezone: 'auto',
  });
  try {
    const r = await fetch(`${ADRESA}?${p}`, { signal });
    if (!r.ok) return null;
    const j = (await r.json()) as { hourly?: Record<string, (number | null)[] | string[]> };
    const h = j.hourly;
    if (!h?.time) return null;
    // "snowfall" je kontrolna verzija, "snowfall_member01…39" ostale.
    const clanovi = Object.keys(h)
      .filter((k) => k.startsWith('snowfall'))
      .map((k) => (h[k] as (number | null)[]).map((v) => v ?? 0));
    const ansambl: Ansambl = { sati: h.time as string[], clanovi };
    zadnje = { kljuc, kad: Date.now(), ansambl };
    return ansambl;
  } catch {
    return null;
  }
}
