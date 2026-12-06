import { kpPoSatu, type Visina } from '../logic/dron';
import type { Mjesto } from '../tipovi';

/*
 * Vjetar na 80 i 120 m, za dron. Glavni model (ICON-2I) ga nema, pa ga uzimamo iz
 * ICON-a (icon_seamless: ICON-D2/EU/global, ista porodica). Vremena su lokalna za
 * mjesto (timezone=auto), isti ključ kao Sat.vrijeme.
 * Uz to Kp indeks (NOAA SWPC, javno, 3-satni blokovi, izmjereno + prognoza 3 dana).
 */

const KP = 'https://services.swpc.noaa.gov/products/noaa-planetary-k-index-forecast.json';

async function kpZapisi(signal?: AbortSignal): Promise<{ time_tag: string; kp: number }[]> {
  try {
    const r = await fetch(KP, { signal });
    return r.ok ? ((await r.json()) as { time_tag: string; kp: number }[]) : [];
  } catch {
    // Kp je dodatak: bez njega ocjena drona ostaje po vremenu.
    return [];
  }
}

const ADRESA = 'https://api.open-meteo.com/v1/forecast';
const PAMTI_MS = 60 * 60 * 1000;
const pamtim = new Map<string, { kad: number; v: Map<string, Visina> }>();

export async function dohvatiVisine(m: Mjesto, signal?: AbortSignal): Promise<Map<string, Visina> | null> {
  const kljuc = `${m.lat.toFixed(2)},${m.lon.toFixed(2)}`;
  const staro = pamtim.get(kljuc);
  if (staro && Date.now() - staro.kad < PAMTI_MS) return staro.v;
  const p = new URLSearchParams({
    latitude: m.lat.toFixed(4),
    longitude: m.lon.toFixed(4),
    hourly: 'wind_speed_80m,wind_speed_120m',
    models: 'icon_seamless',
    forecast_days: '2',
    timezone: 'auto',
    wind_speed_unit: 'kmh',
  });
  try {
    const kp = kpZapisi(signal);
    const o = await fetch(`${ADRESA}?${p}`, { signal });
    if (!o.ok) return null;
    const j = (await o.json()) as {
      utc_offset_seconds?: number;
      hourly?: { time?: string[]; wind_speed_80m?: (number | null)[]; wind_speed_120m?: (number | null)[] };
    };
    const h = j.hourly;
    const kpSati = kpPoSatu(await kp, j.utc_offset_seconds ?? 0);
    const v = new Map<string, Visina>();
    (h?.time ?? []).forEach((t, i) => {
      const v80 = h?.wind_speed_80m?.[i];
      const v120 = h?.wind_speed_120m?.[i];
      const k = kpSati.get(t);
      if (v80 != null && v120 != null) v.set(t, k == null ? { v80, v120 } : { v80, v120, kp: k });
    });
    pamtim.set(kljuc, { kad: Date.now(), v });
    return v;
  } catch {
    return null;
  }
}
