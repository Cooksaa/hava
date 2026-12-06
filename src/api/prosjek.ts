import { izracunajProsjek, type Prosjek } from '../logic/prosjek';
import type { Mjesto } from '../tipovi';

/*
 * Prosjek za mjesto: Open-Meteo historical forecast API (arhiva prognoza modela),
 * 2021–2025, dnevni max i min (~40 KB). Računa se jednom po mjestu i pamti u telefonu,
 * jer se ne mijenja. Vidi logic/prosjek.ts zašto ne ERA5.
 */

const ADRESA = 'https://historical-forecast-api.open-meteo.com/v1/forecast';
const OD = '2021-01-01';
const DO = '2025-12-31';
const KLJUC = 'prosjek:v1:';

export async function dohvatiProsjek(m: Mjesto, signal?: AbortSignal): Promise<Prosjek | null> {
  const kljuc = `${KLJUC}${m.lat.toFixed(2)},${m.lon.toFixed(2)}`;
  try {
    const z = localStorage.getItem(kljuc);
    if (z) return JSON.parse(z) as Prosjek;
  } catch {
    /* nema spremljenog */
  }
  const p = new URLSearchParams({
    latitude: m.lat.toFixed(4),
    longitude: m.lon.toFixed(4),
    start_date: OD,
    end_date: DO,
    daily: 'temperature_2m_max,temperature_2m_min',
    timezone: 'auto',
  });
  try {
    const r = await fetch(`${ADRESA}?${p}`, { signal });
    if (!r.ok) return null;
    const j = (await r.json()) as { daily?: { time: string[]; temperature_2m_max: (number | null)[]; temperature_2m_min: (number | null)[] } };
    const d = j.daily;
    if (!d?.time?.length) return null;
    const prosjek = izracunajProsjek(d.time, d.temperature_2m_max, d.temperature_2m_min);
    try {
      localStorage.setItem(kljuc, JSON.stringify(prosjek));
    } catch {
      /* pun storage: računa se opet sljedeći put */
    }
    return prosjek;
  } catch {
    // Dodatak: bez njega ostaje prognoza.
    return null;
  }
}
