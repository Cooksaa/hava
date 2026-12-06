/*
 * Mjesec za fotografe: faza, osvijetljenost, izlazak i zalazak.
 * Formule niske tačnosti (Meeus; iste koristi SunCalc, MIT), dovoljno za ±2 min
 * kod izlaska i zalaska. Sve se računa u telefonu, bez servisa.
 */

const rad = Math.PI / 180;
const NAGIB = rad * 23.4397;
const SINODICKI = 29.530588853;
/** Visina Mjesečevog centra kad "izlazi" (paralaksa i refrakcija), kao SunCalc. */
const H0 = 0.133 * rad;

const dani = (ms: number): number => ms / 864e5 - 10957.5; // od J2000.0

function polozaj(d: number): { ra: number; dec: number } {
  const L = rad * (218.316 + 13.176396 * d);
  const M = rad * (134.963 + 13.064993 * d);
  const F = rad * (93.272 + 13.22935 * d);
  const l = L + rad * 6.289 * Math.sin(M);
  const b = rad * 5.128 * Math.sin(F);
  return {
    ra: Math.atan2(Math.sin(l) * Math.cos(NAGIB) - Math.tan(b) * Math.sin(NAGIB), Math.cos(l)),
    dec: Math.asin(Math.sin(b) * Math.cos(NAGIB) + Math.cos(b) * Math.sin(NAGIB) * Math.sin(l)),
  };
}

/** Visina Mjeseca iznad horizonta, radijani. */
export function visinaMjeseca(ms: number, lat: number, lon: number): number {
  const d = dani(ms);
  const { ra, dec } = polozaj(d);
  const H = rad * (280.16 + 360.9856235 * d) + rad * lon - ra;
  const fi = rad * lat;
  return Math.asin(Math.sin(fi) * Math.sin(dec) + Math.cos(fi) * Math.cos(dec) * Math.cos(H));
}

export interface Faza {
  /** 0 mlađak, 0,5 pun, 1 opet mlađak */
  starost: number;
  /** osvijetljeni dio, 0–1 */
  osvijetljeno: number;
  ime: string;
}

/** Referentni mlađak: 6.1.2000 18:14 UTC. */
const MLADJAK = Date.UTC(2000, 0, 6, 18, 14);

export function faza(ms: number): Faza {
  const starost = ((((ms - MLADJAK) / 864e5) % SINODICKI) + SINODICKI) % SINODICKI / SINODICKI;
  const osvijetljeno = (1 - Math.cos(2 * Math.PI * starost)) / 2;
  const ime =
    osvijetljeno < 0.04
      ? 'mlađak'
      : osvijetljeno > 0.96
        ? 'pun'
        : Math.abs(osvijetljeno - 0.5) < 0.08
          ? starost < 0.5
            ? 'prva četvrt'
            : 'zadnja četvrt'
          : starost < 0.5
            ? 'raste'
            : 'opada';
  return { starost, osvijetljeno, ime };
}

export interface IzlazakZalazak {
  /** ms, null kad tog dana ne izlazi / ne zalazi */
  izlazi: number | null;
  zalazi: number | null;
}

/**
 * Izlazak i zalazak u danu [od, od + 24 h): korak od 10 min, presjek linearno.
 * @param od ms početka lokalnog dana (ponoć mjesta)
 */
export function izlazakZalazak(od: number, lat: number, lon: number): IzlazakZalazak {
  const KORAK = 10 * 60_000;
  let izlazi: number | null = null;
  let zalazi: number | null = null;
  let prije = visinaMjeseca(od, lat, lon) - H0;
  for (let t = od + KORAK; t <= od + 864e5; t += KORAK) {
    const sad = visinaMjeseca(t, lat, lon) - H0;
    if ((prije < 0) !== (sad < 0)) {
      const presjek = t - KORAK + (KORAK * prije) / (prije - sad);
      if (prije < 0 && izlazi === null) izlazi = presjek;
      if (prije >= 0 && zalazi === null) zalazi = presjek;
    }
    prije = sad;
  }
  return { izlazi, zalazi };
}

/** Na 5 minuta: formule su tačne na par minuta, pa "oko 4:45", ne "4:46". */
const pet = (ms: number): number => Math.round(ms / 300_000) * 300_000;

/** "Mjesec je pun (98 %), izlazi oko 16:40, zalazi oko 7:10." — sat(ms) daje lokalno "HH:MM". */
export function mjesecRecenica(ms: number, od: number, lat: number, lon: number, sat: (ms: number) => string): string {
  const f = faza(ms);
  const { izlazi, zalazi } = izlazakZalazak(od, lat, lon);
  const dijelovi = [
    `Mjesec ${f.ime === 'pun' || f.ime === 'mlađak' ? `je ${f.ime}` : f.ime} (${Math.round(f.osvijetljeno * 100)} %)`,
    izlazi !== null ? `izlazi oko ${sat(pet(izlazi))}` : '',
    zalazi !== null ? `zalazi oko ${sat(pet(zalazi))}` : '',
  ].filter(Boolean);
  return `${dijelovi.join(', ')}.`;
}
