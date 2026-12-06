/*
 * Vjetar riječima, kako se kod nas kaže.
 *
 * Smjer je meteorološki: odakle vjetar DOLAZI (0° = sa sjevera, 90° = s istoka).
 * U Hercegovini i na primorju sjeveroistočnjak je bura, a jugoistočnjak i južnjak jugo.
 * Drugdje (Sarajevo, Tuzla…) ta imena ne znače ništa, pa se kaže "s juga" i sl.
 */

const STRANE = [
  'sa sjevera',
  'sa sjeveroistoka',
  's istoka',
  's jugoistoka',
  's juga',
  's jugozapada',
  'sa zapada',
  'sa sjeverozapada',
] as const;

/** "s juga" za 180°. */
export function odakle(smjer: number): string {
  const i = Math.round((((smjer % 360) + 360) % 360) / 45) % 8;
  return STRANE[i]!;
}

/** Hercegovina, dolina Neretve i južni Jadran: tu se vjetar zove bura i jugo. */
export function jadranskiKraj(lat: number, lon: number): boolean {
  return lat > 42 && lat < 43.75 && lon > 15.9 && lon < 18.6;
}

export type Jacina = 'nema' | 'slab' | 'umjeren' | 'jak' | 'olujni';

/** Po srednjoj brzini na 10 m, km/h (Beaufortova skala, grubo). */
export function jacinaVjetra(kmh: number): Jacina {
  return kmh < 6 ? 'nema' : kmh < 20 ? 'slab' : kmh < 39 ? 'umjeren' : kmh < 62 ? 'jak' : 'olujni';
}

/** Udari se pominju tek kad su ozbiljni i primjetno jači od srednjeg vjetra. */
export const vrijediUdare = (vjetar: number, udari: number): boolean => udari >= 45 && udari - vjetar >= 15;

const PRIDJEV: Record<Exclude<Jacina, 'nema'>, [m: string, z: string, s: string]> = {
  slab: ['Vjetar slab', 'Slaba', 'Slabo'],
  umjeren: ['Umjeren vjetar', 'Umjerena', 'Umjereno'],
  jak: ['Jak vjetar', 'Jaka', 'Jako'],
  olujni: ['Olujni vjetar', 'Olujna', 'Olujno'],
};

/**
 * "Jaka bura, udari do 80 km/h", "Umjeren vjetar s juga", "Bez vjetra".
 * @param smjer odakle puše, stepeni; bez smjera (stara spremljena prognoza) samo jačina
 */
export function vjetarRecenica(vjetar: number, udari: number, smjer?: number, jadran = false): string {
  const j = jacinaVjetra(vjetar);
  let osnovno: string;
  if (j === 'nema') {
    osnovno = 'Bez vjetra';
  } else {
    const [muski, zenski, srednji] = PRIDJEV[j];
    const lok = smjer === undefined ? null : lokalniVjetar(smjer, jadran);
    if (lok === 'bura') osnovno = `${zenski} bura`;
    else if (lok === 'jugo') osnovno = `${srednji} jugo`;
    else if (smjer !== undefined && j !== 'slab') osnovno = `${muski} ${odakle(smjer)}`;
    else osnovno = muski;
  }
  return vrijediUdare(vjetar, udari) ? `${osnovno}, udari do ${Math.round(udari)} km/h` : osnovno;
}

const IMENA = ['sjeverni', 'sjeveroistočni', 'istočni', 'jugoistočni', 'južni', 'jugozapadni', 'zapadni', 'sjeverozapadni'] as const;

/** "sjeveroistočni" za 45° (odakle puše). */
export function smjerIme(smjer: number): string {
  return IMENA[Math.round((((smjer % 360) + 360) % 360) / 45) % 8]!;
}

/**
 * Bura ili jugo, samo u jadranskom kraju; inače null.
 * Bura: od sjevera do istok-sjeveroistoka (u Mostaru niz Neretvu puše sa sjevera,
 * na primorju sa sjeveroistoka). Jugo: od jugoistoka do juga.
 */
export function lokalniVjetar(smjer: number, jadran: boolean): 'bura' | 'jugo' | null {
  if (!jadran) return null;
  const s = ((smjer % 360) + 360) % 360;
  if (s >= 345 || s <= 80) return 'bura';
  if (s >= 100 && s <= 200) return 'jugo';
  return null;
}

/** Udari riječima: "slabi" do 30, "umjereni" do 50, "jaki" do 75, "olujni" od 75 km/h. */
export function jacinaUdara(udari: number): string {
  return udari < 30 ? 'slabi' : udari < 50 ? 'umjereni' : udari < 75 ? 'jaki' : 'olujni';
}

/** "sjeveroistočni (bura)", "južni", "tiho" — za detalje sata. */
export function smjerOpis(vjetar: number, smjer: number | undefined, jadran: boolean): string {
  if (jacinaVjetra(vjetar) === 'nema' || smjer === undefined) return 'tiho';
  const lok = lokalniVjetar(smjer, jadran);
  return lok ? `${smjerIme(smjer)} (${lok})` : smjerIme(smjer);
}
