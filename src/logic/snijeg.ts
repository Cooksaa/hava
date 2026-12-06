import type { Sat } from '../tipovi';

/*
 * Snijeg u narednih 36 sati, jednom rečenicom: "Snijeg noćas od 2h do 9h, napada ~8 cm."
 * Količina je zbir novog snijega po satima (Open-Meteo "snowfall", cm; prosjek ICON-2I
 * i C-LAEF gdje su oba). Pada li ili ne odlučuje 0,1 cm u satu; jedna-dvije rupe od po
 * sat ne prekidaju snijeg. Manje od 1 cm ukupno je "malo snijega".
 */

const SATI = 36;
const PRAG_CM = 0.1;
/** Do ovoliko sati bez snijega i dalje je isti snijeg. */
const RUPA = 2;

export interface Snijeg {
  /** Pada već sad (ovaj sat). */
  pada: boolean;
  /** "2026-12-07T02:00" */
  od: string;
  /** Prvi sat bez snijega poslije; null = ne staje u 36 sati. */
  do: string | null;
  cm: number;
  recenica: string;
}

/** "noćas", "jutros", "danas", "večeras", "sutra", "sutra uveče" za sat u odnosu na sad. */
export function dobaDana(vrijeme: string, sad: string): string {
  const danas = sad.slice(0, 10);
  const sat = Number(vrijeme.slice(11, 13));
  const satSad = Number(sad.slice(11, 13));
  const datum = vrijeme.slice(0, 10);
  if (datum === danas) {
    if (sat >= 18) return 'večeras';
    if (sat < 6 && satSad < 6) return 'noćas';
    return satSad < 12 && sat < 12 ? 'jutros' : 'danas';
  }
  // Sutra prije 6h, gledano uveče, je još "noćas".
  if (sat < 6 && satSad >= 18) return 'noćas';
  if (sat >= 18) return 'sutra uveče';
  return 'sutra';
}

const h = (v: string): string => `${Number(v.slice(11, 13))}h`;

function kolicina(cm: number): string {
  return cm < 1 ? 'malo snijega' : `~${Math.round(cm)} cm`;
}

/**
 * @param sati satna prognoza (snijegCm može nedostajati u staroj spremljenoj)
 * @param sad lokalno vrijeme mjesta, "2026-12-06T19:40"
 */
export function snijeg(sati: Sat[], sad: string): Snijeg | null {
  const odSad = `${sad.slice(0, 13)}:00`;
  const prozor = sati.filter((s) => s.vrijeme >= odSad).slice(0, SATI);
  const prvi = prozor.findIndex((s) => (s.snijegCm ?? 0) >= PRAG_CM);
  if (prvi < 0) return null;

  let cm = 0;
  let zadnji = prvi;
  for (let i = prvi; i < prozor.length; i++) {
    const c = prozor[i]!.snijegCm ?? 0;
    if (c >= PRAG_CM) {
      cm += c;
      zadnji = i;
    } else if (i - zadnji > RUPA) break;
  }
  if (cm < 0.3) return null;

  const pada = prvi === 0;
  const od = prozor[prvi]!.vrijeme;
  const kraj = prozor[zadnji + 1]?.vrijeme ?? null;
  // Dan se pominje samo kad snijeg pređe ponoć: "večeras od 20h do sutra u 8h".
  const doKad = kraj ? (kraj.slice(0, 10) === od.slice(0, 10) ? `do ${h(kraj)}` : `do sutra u ${h(kraj)}`) : '';

  let recenica: string;
  if (pada) {
    recenica = kraj
      ? `Pada snijeg, ${doKad}${cm >= 1 ? ` još ${kolicina(cm)}` : ''}.`
      : `Pada snijeg, ne staje do sutra; napada ${kolicina(cm)}.`;
  } else {
    const kada = `${dobaDana(od, sad)} od ${h(od)}`;
    recenica = cm < 1 ? `Malo snijega ${kada}.` : `Snijeg ${kada}${kraj ? ` ${doKad}` : ''}, napada ${kolicina(cm)}.`;
  }
  return { pada, od, do: kraj, cm: Math.round(cm * 10) / 10, recenica: recenica.replace(/^./, (c) => c.toUpperCase()) };
}

/** 40 verzija prognoze snijega po satu (cm), lokalno vrijeme kao u prognozi. */
export interface Ansambl {
  sati: string[];
  clanovi: number[][];
}

export type Sigurnost = 'skoro sigurno' | 'vjerovatno' | 'nesigurno';

/**
 * Koliko verzija ansambla daje snijeg u istom periodu: bar 1 cm kad glavna prognoza kaže
 * 1 cm ili više, inače bar 0,3 cm. 80% i više: skoro sigurno; pola: vjerovatno.
 */
export function sigurnostSnijega(s: Snijeg, a: Ansambl | null): Sigurnost | null {
  if (!a || !a.clanovi.length) return null;
  const od = a.sati.indexOf(s.od);
  if (od < 0) return null;
  const doI = s.do ? a.sati.indexOf(s.do) : -1;
  const kraj = doI > od ? doI : Math.min(a.sati.length, od + SATI);
  const prag = s.cm >= 1 ? 1 : 0.3;
  const slazu = a.clanovi.filter((c) => c.slice(od, kraj).reduce((x, y) => x + y, 0) >= prag).length;
  const udio = slazu / a.clanovi.length;
  return udio >= 0.8 ? 'skoro sigurno' : udio >= 0.5 ? 'vjerovatno' : 'nesigurno';
}

/** Rečenica o snijegu s dodatkom sigurnosti: "…, napada ~8 cm. Skoro sigurno." */
export function snijegSaSigurnoscu(s: Snijeg, a: Ansambl | null): string {
  const sig = sigurnostSnijega(s, a);
  return sig ? `${s.recenica} ${sig.charAt(0).toUpperCase()}${sig.slice(1)}.` : s.recenica;
}
