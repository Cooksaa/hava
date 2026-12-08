import { jePadavina } from '../logic/kodovi';
import type { Dan, Prognoza, Sat } from '../tipovi';

/*
 * Open-Meteo: besplatno, bez ključa, CC BY 4.0 (izvor mora biti naveden u aplikaciji).
 * Besplatno je samo za nekomercijalnu upotrebu.
 *
 * Ovo je jedino mjesto koje zna kako izgleda njihov odgovor.
 */

const ADRESA = 'https://api.open-meteo.com/v1/forecast';

/*
 * Modeli. ICON-2I (talijanska meteorološka služba, mreža od 2 km) pokriva BiH i okolinu
 * oko 3,5 dana unaprijed; u novembru 2026 griješio je u temperaturi ~17% manje od
 * "best_match", a lažne kiše je bilo upola manje.
 * C-LAEF (GeoSphere Austria, 1 km, 60 h) pokriva BiH osim krajnjeg juga (Trebinje, Neum).
 * Prosjek ta dva modela je na stanicama Mostar, Sarajevo, Banja Luka i Tuzla
 * (scripts/verifikacija.mjs, 22.11.–6.12.2026) bio bolji od svakog posebno: temperatura
 * 1,56° greške prema 1,82° (ICON-2I) i 1,72° (C-LAEF), vjetar 10% bolji, propuštene kiše
 * 30 sati prema 46. Gdje nema oba, ide ICON-2I, pa best_match (dalji dani).
 */
const GLAVNI = 'italia_meteo_arpae_icon_2i';
const DRUGI = 'geosphere_claef_austria';
const REZERVA = 'best_match';

/** Ove se uprosječe kad oba modela imaju podatak; ostale (smjer, dan/noć, kod) idu iz jednog. */
const PROSJEK = new Set([
  'temperature_2m',
  'apparent_temperature',
  'relative_humidity_2m',
  'precipitation',
  'snowfall',
  'cloud_cover',
  'wind_speed_10m',
  'wind_gusts_10m',
  'temperature_2m_max',
  'temperature_2m_min',
  'precipitation_sum',
  'wind_speed_10m_max',
  'sunshine_duration',
  'cloud_cover_low',
]);

/** Glavni i drugi model, za upite koji spajaju samo njih (put, planina). */
export const MODELI_DETALJNI = `${GLAVNI},${DRUGI}`;

const SADA = [
  'temperature_2m',
  'relative_humidity_2m',
  'apparent_temperature',
  'precipitation',
  'weather_code',
  'is_day',
  'wind_speed_10m',
  'wind_gusts_10m',
  'wind_direction_10m',
].join(',');

const PO_SATIMA = [
  'temperature_2m',
  'apparent_temperature',
  'relative_humidity_2m',
  'precipitation_probability',
  'precipitation',
  'snowfall',
  'weather_code',
  'cloud_cover',
  'wind_speed_10m',
  'wind_gusts_10m',
  'wind_direction_10m',
  'is_day',
].join(',');

const PO_DANIMA = [
  'weather_code',
  'temperature_2m_max',
  'temperature_2m_min',
  'precipitation_probability_max',
  'precipitation_sum',
  'wind_speed_10m_max',
  'sunshine_duration',
  'sunrise',
  'sunset',
].join(',');

type Niz = (number | null)[];

/** Dio Open-Meteo odgovora koji koristimo (poslije spajanja modela). */
export interface OmOdgovor {
  utc_offset_seconds: number;
  elevation?: number;
  current: {
    time: string;
    temperature_2m: number | null;
    relative_humidity_2m: number | null;
    apparent_temperature: number | null;
    precipitation: number | null;
    weather_code: number | null;
    is_day: number | null;
    wind_speed_10m: number | null;
    wind_gusts_10m: number | null;
    wind_direction_10m?: number | null;
  };
  hourly: {
    time: string[];
    temperature_2m: Niz;
    /** stariji odgovori (test, keš) ga nemaju */
    apparent_temperature?: Niz;
    relative_humidity_2m: Niz;
    precipitation_probability: Niz;
    precipitation: Niz;
    /** cm u satu; stariji odgovori (test, keš) ga nemaju */
    snowfall?: Niz;
    weather_code: Niz;
    cloud_cover: Niz;
    wind_speed_10m: Niz;
    wind_gusts_10m: Niz;
    wind_direction_10m?: Niz;
    is_day: Niz;
  };
  daily: {
    time: string[];
    weather_code: Niz;
    temperature_2m_max: Niz;
    temperature_2m_min: Niz;
    precipitation_probability_max: Niz;
    precipitation_sum: Niz;
    wind_speed_10m_max: Niz;
    /** sekunde sunca u danu; stariji odgovori ga nemaju */
    sunshine_duration?: Niz;
    sunrise: string[];
    sunset: string[];
  };
}

/** Odgovor kako stiže: kolone s nastavkom po modelu, ili bez njega ako je ostao samo jedan. */
export type OmSirovo = Record<string, unknown> & {
  current: OmOdgovor['current'];
  hourly: Record<string, unknown[]>;
  daily: Record<string, unknown[]>;
};

/**
 * ICON-2I nema vjerovatnoću kiše. Uzima se ona iz best_match (ansambl), ali odluku
 * donosi ICON-2I: suh sat najviše 30%, mokar najmanje 60% (pragovi aplikacije su 35–40%).
 * Mjerenja su pokazala da miješanje količina s best_match samo kvari pogodak (s C-LAEF-om
 * je prosjek bolji, vidi gore).
 */
const SUHO_NAJVISE = 30;
const MOKRO_NAJMANJE = 60;
const MOKRO_MM = 0.1;

function kolona(dio: Record<string, unknown[]>, ime: string, model: string): unknown[] | undefined {
  return dio[`${ime}_${model}`] ?? (model === REZERVA ? dio[ime] : undefined);
}

const jedna = (x: number): number => Math.round(x * 10) / 10;

/**
 * Šifra vremena kad su modeli uprosječeni: ona koja se slaže s prosječnom kišom
 * (mokro → šifra padavine, suho → bez padavine), prednost ima ICON-2I.
 */
function kodZaProsjek(a: number, b: number, mokro: boolean): number {
  if (jePadavina(a) === mokro) return a;
  if (jePadavina(b) === mokro) return b;
  return a;
}

/**
 * Kolone svih modela u jednu: prosjek ICON-2I i C-LAEF gdje su oba (PROSJEK), inače ICON-2I,
 * inače best_match; šifra vremena usklađena s prosječnom kišom (kolona `kisa`).
 * Koriste je i Putujem (api/put.ts) i Planina (api/planina.ts).
 */
export function spojiKolone(dio: Record<string, unknown[]>, imena: string[], kisa: string): Record<string, unknown[]> {
  const vrijeme = dio.time ?? [];
  const izlaz: Record<string, unknown[]> = { time: vrijeme };
  const kolone = (ime: string) => [GLAVNI, DRUGI, REZERVA].map((m) => kolona(dio, ime, m) as Niz | undefined);
  for (const ime of imena) {
    const [g, d, r] = kolone(ime);
    izlaz[ime] = vrijeme.map((_, i) => {
      const a = g?.[i];
      const b = d?.[i];
      if (a != null && b != null && PROSJEK.has(ime)) return jedna((a + b) / 2);
      return a ?? r?.[i] ?? null;
    });
  }
  // Šifra vremena: gdje su oba modela, slaže se s prosječnom kišom.
  const [kg, kd] = kolone('weather_code');
  const mm = izlaz[kisa] as Niz | undefined;
  if (kg && kd && mm && izlaz.weather_code) {
    izlaz.weather_code = (izlaz.weather_code as Niz).map((v, i) => {
      const a = kg[i];
      const b = kd[i];
      if (a == null || b == null) return v;
      return kodZaProsjek(a, b, (mm[i] ?? 0) >= MOKRO_MM);
    });
  }
  return izlaz;
}

/**
 * Modeli u jedan odgovor: prosjek ICON-2I i C-LAEF gdje su oba, inače ICON-2I,
 * inače best_match.
 */
export function spojiModele(o: OmSirovo): OmOdgovor {
  const hourly = spojiKolone(o.hourly, PO_SATIMA.split(','), 'precipitation');
  const daily = spojiKolone(o.daily, PO_DANIMA.split(','), 'precipitation_sum');

  const mmGlavni = kolona(o.hourly, 'precipitation', GLAVNI) as Niz | undefined;
  if (mmGlavni) {
    const mmSpojeno = hourly.precipitation as Niz;
    const vjer = (hourly.precipitation_probability as Niz).map((v, i) => {
      const mm = mmGlavni[i] == null ? null : mmSpojeno[i];
      if (mm == null) return v;
      return mm >= MOKRO_MM ? Math.max(v ?? 0, MOKRO_NAJMANJE) : Math.min(v ?? 0, SUHO_NAJVISE);
    });
    hourly.precipitation_probability = vjer;
    // Dnevni maksimum iz satnih, za dane koje ICON-2I pokriva cijele.
    const sumaGlavni = kolona(o.daily, 'precipitation_sum', GLAVNI) as Niz | undefined;
    const satiVrijeme = hourly.time as string[];
    const stari = daily.precipitation_probability_max as Niz;
    daily.precipitation_probability_max = (daily.time as string[]).map((datum, d) => {
      if (sumaGlavni?.[d] == null) return stari[d] ?? null;
      let max = 0;
      satiVrijeme.forEach((t, i) => {
        if (t.startsWith(datum)) max = Math.max(max, vjer[i] ?? 0);
      });
      return max;
    });
  }

  return {
    utc_offset_seconds: (o.utc_offset_seconds as number) ?? 0,
    elevation: o.elevation as number | undefined,
    current: o.current,
    hourly: hourly as unknown as OmOdgovor['hourly'],
    daily: daily as unknown as OmOdgovor['daily'],
  };
}

export class GreskaPrognoze extends Error {
  constructor(
    poruka: string,
    /** "mreza": nema veze. "server": Open-Meteo je odgovorio greškom. */
    readonly vrsta: 'mreza' | 'server',
  ) {
    super(poruka);
    this.name = 'GreskaPrognoze';
  }
}

const broj = (niz: Niz, i: number): number => niz[i] ?? 0;

/** Smjer nema smislenu nulu (0 = sjever), pa rupa ostaje rupa. */
function smjerSata(niz: Niz | undefined, i: number): { smjer?: number } {
  const v = niz?.[i];
  return typeof v === 'number' ? { smjer: v } : {};
}

/** Open-Meteo odgovor → naš oblik. Rupe u podacima (null) postaju 0. */
export function uPrognozu(o: OmOdgovor): Prognoza {
  const h = o.hourly;
  const sati: Sat[] = h.time.map((vrijeme, i) => ({
    vrijeme,
    datum: vrijeme.slice(0, 10),
    sat: Number(vrijeme.slice(11, 13)),
    temp: broj(h.temperature_2m, i),
    ...(h.apparent_temperature ? { osjecaj: broj(h.apparent_temperature, i) } : {}),
    vlaga: broj(h.relative_humidity_2m, i),
    kisaVjer: broj(h.precipitation_probability, i),
    kisaMm: broj(h.precipitation, i),
    ...(h.snowfall ? { snijegCm: broj(h.snowfall, i) } : {}),
    kod: broj(h.weather_code, i),
    oblaci: broj(h.cloud_cover, i),
    vjetar: broj(h.wind_speed_10m, i),
    udari: broj(h.wind_gusts_10m, i),
    ...smjerSata(h.wind_direction_10m, i),
    dan: broj(h.is_day, i) === 1,
  }));

  const d = o.daily;
  const dani: Dan[] = d.time.map((datum, i) => ({
    datum,
    kod: broj(d.weather_code, i),
    tMax: broj(d.temperature_2m_max, i),
    tMin: broj(d.temperature_2m_min, i),
    kisaVjerMax: broj(d.precipitation_probability_max, i),
    kisaMm: broj(d.precipitation_sum, i),
    vjetarMax: broj(d.wind_speed_10m_max, i),
    ...(d.sunshine_duration?.[i] != null ? { sunceH: Math.round(d.sunshine_duration[i]! / 3600) } : {}),
    izlazak: d.sunrise[i] ?? `${datum}T06:00`,
    zalazak: d.sunset[i] ?? `${datum}T18:00`,
  }));

  const c = o.current;
  return {
    pomakSek: o.utc_offset_seconds ?? 0,
    ...(typeof o.elevation === 'number' ? { visina: o.elevation } : {}),
    sada: {
      vrijeme: c.time,
      temp: c.temperature_2m ?? 0,
      osjecaj: c.apparent_temperature ?? c.temperature_2m ?? 0,
      vlaga: c.relative_humidity_2m ?? 0,
      kisaMm: c.precipitation ?? 0,
      kod: c.weather_code ?? 0,
      dan: c.is_day === 1,
      vjetar: c.wind_speed_10m ?? 0,
      udari: c.wind_gusts_10m ?? 0,
      ...(typeof c.wind_direction_10m === 'number' ? { smjer: c.wind_direction_10m } : {}),
    },
    sati,
    dani,
  };
}

interface Koordinate {
  lat: number;
  lon: number;
}

function adresa(mjesta: Koordinate[], dana: number): string {
  const p = new URLSearchParams({
    latitude: mjesta.map((m) => m.lat.toFixed(4)).join(','),
    longitude: mjesta.map((m) => m.lon.toFixed(4)).join(','),
    // "auto" daje lokalno vrijeme mjesta, pa pretraga radi i van BiH.
    timezone: 'auto',
    forecast_days: String(dana),
    wind_speed_unit: 'kmh',
    // Prvi model daje i "sada" (current).
    models: `${GLAVNI},${DRUGI},${REZERVA}`,
    current: SADA,
    hourly: PO_SATIMA,
    daily: PO_DANIMA,
  });
  return `${ADRESA}?${p}`;
}

async function dohvati(url: string, signal?: AbortSignal): Promise<unknown> {
  let odgovor: Response;
  try {
    odgovor = await fetch(url, { signal });
  } catch (e) {
    if (e instanceof DOMException && e.name === 'AbortError') throw e;
    throw new GreskaPrognoze('Nema veze s internetom.', 'mreza');
  }
  if (!odgovor.ok) throw new GreskaPrognoze(`Open-Meteo: ${odgovor.status}`, 'server');
  return odgovor.json();
}

/** Prognoza za jedno mjesto, 7 dana. */
export async function dohvatiPrognozu(mjesto: Koordinate, signal?: AbortSignal): Promise<Prognoza> {
  return uPrognozu(spojiModele((await dohvati(adresa([mjesto], 7), signal)) as OmSirovo));
}

/**
 * Više mjesta u jednom zahtjevu. "Pada li u…?": dva dana su dovoljna za narednih 12 sati;
 * rečenica za BiH traži 5 (sutra i promjena u naredna 4 dana).
 */
export async function dohvatiPrognoze(mjesta: Koordinate[], signal?: AbortSignal, dana = 2): Promise<Prognoza[]> {
  const odgovor = await dohvati(adresa(mjesta, dana), signal);
  // Za jedno mjesto stiže objekt, za više niz.
  const lista = (Array.isArray(odgovor) ? odgovor : [odgovor]) as OmSirovo[];
  return lista.map((o) => uPrognozu(spojiModele(o)));
}
