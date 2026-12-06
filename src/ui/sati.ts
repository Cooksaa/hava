import { danKratko, opisVremena, stepeni } from '../tekst';
import { jacinaUdara, jadranskiKraj, smjerOpis, vjetarRecenica, vrijediUdare } from '../logic/vjetar';
import type { Prognoza, Sat } from '../tipovi';
import { html, type Sirovo } from './html';
import { ikonaUi, ikonaVremena, ikonaZaKod } from './ikone';

/* Sati: lista koja se vuče u stranu. Koristi je početni ekran i detalji grada. */

/** Ispod ove vjerovatnoće (%) kišu ne pominjemo: samo bi pravila šum. */
export const PRAG_KISE = 20;

export function narednaDvadesetCetiri(p: Prognoza): Sat[] {
  const kljuc = p.sada.vrijeme.slice(0, 13);
  const od = Math.max(
    0,
    p.sati.findIndex((s) => s.vrijeme.slice(0, 13) === kljuc),
  );
  const sati = p.sati.slice(od, od + 24);
  const prvi = sati[0];
  if (!prvi) return sati;
  // "Sad" mora reći isto što i veliki broj gore: trenutno mjerenje, ne prognozu za taj sat.
  // Ako baš sad pada, vjerovatnoća za ovaj sat nema smisla, pada.
  const { sada } = p;
  sati[0] = {
    ...prvi,
    temp: sada.temp,
    osjecaj: sada.osjecaj,
    kod: sada.kod,
    dan: sada.dan,
    vjetar: sada.vjetar,
    udari: sada.udari,
    ...(sada.smjer !== undefined ? { smjer: sada.smjer } : {}),
    kisaVjer: sada.kisaMm > 0 ? 100 : prvi.kisaVjer,
  };
  return sati;
}

/** Brzinu vjetra pokazujemo tek kad se osjeti; smjer već od laganog vjetra (bura, jugo). */
const PRAG_VJETRA = 20;
const PRAG_SMJERA = 5;
const vjetrovito = (s: Sat): boolean => s.vjetar >= PRAG_VJETRA || vrijediUdare(s.vjetar, s.udari);
const imaSmjer = (s: Sat): boolean => s.smjer !== undefined && s.vjetar >= PRAG_SMJERA;

/** Strelica pokazuje kuda vjetar nosi (suprotno od "odakle"); ikona sama gleda gore-lijevo (315°). */
function vjetarSata(s: Sat): Sirovo {
  const okret = imaSmjer(s) ? Math.round(s.smjer! + 180 - 315) : null;
  return html`${okret === null ? '' : html`<span class="sat__smjer ${vjetrovito(s) ? '' : 'sat__smjer--tiho'}" style="--okret:${okret}deg">${ikonaUi('smjer')}</span>`}${vjetrovito(s) ? Math.round(s.vjetar) : ''}`;
}

/** Sama lista. Prvi sat je "Sad", ponoć nosi ime dana. Sa `klik` je svaki sat dugme za detalje. */
export function listaSati(sati: Sat[], opis: string, klik = false): Sirovo {
  const imaVjetra = sati.some((s) => vjetrovito(s) || imaSmjer(s));
  return html`
    <ul class="sati ${imaVjetra ? 'sati--vjetar' : ''}" tabindex="0" aria-label="${opis}">
      ${sati.map((s, i) => {
        const kad = i === 0 ? 'Sad' : s.sat === 0 ? danKratko(s.datum) : `${s.sat}h`;
        const istaknuto = i === 0 || s.sat === 0;
        const sadrzaj = html`
            <span class="sat__kad ${istaknuto ? 'sat__kad--jako' : ''} broj">${kad}</span>
            ${ikonaVremena(ikonaZaKod(s.kod, s.dan), 'sat__ikona')}
            <span class="sat__temp broj">${stepeni(s.temp)}</span>
            <span class="sat__kisa broj">
              ${s.kisaVjer >= PRAG_KISE ? html`${ikonaUi('kap', 'kap')}${Math.round(s.kisaVjer)}%` : ''}
            </span>
            ${imaVjetra ? html`<span class="sat__vjetar broj">${vjetarSata(s)}</span>` : ''}`;
        return klik
          ? html`<li class="sat-omot">
              <button class="sat sat--dugme" type="button" data-akcija="sat" data-vrijeme="${s.vrijeme}" aria-haspopup="dialog"
                aria-label="${kad}, ${stepeni(s.temp)}, detalji">${sadrzaj}</button>
            </li>`
          : html`<li class="sat">${sadrzaj}</li>`;
      })}
    </ul>
  `;
}

export function prikaziSate(p: Prognoza): Sirovo {
  const sati = narednaDvadesetCetiri(p);
  if (!sati.length) return html``;
  return html`
    <section class="blok" aria-labelledby="sati-naslov">
      <h2 class="blok__naslov" id="sati-naslov">Narednih 24 sata</h2>
      ${listaSati(sati, 'Narednih 24 sata', true)}
    </section>
  `;
}

/** Naslov za detalje sata: "Sad", "Danas u 14h", "Sutra u 9h", "Utorak u 8h". */
export function naslovSata(s: Sat, prvi: boolean, danas: string): string {
  if (prvi) return 'Sad';
  const sutra = new Date(Date.parse(`${danas}T12:00:00Z`) + 864e5).toISOString().slice(0, 10);
  const dan = s.datum === danas ? 'Danas' : s.datum === sutra ? 'Sutra' : danKratko(s.datum);
  return `${dan} u ${s.sat}h`;
}

/** Detalji jednog sata: rečenica pa činjenice (dodir na sat u satnoj prognozi). */
export function satDetalji(s: Sat, lat: number, lon: number): Sirovo {
  const kisa = s.kisaMm >= 0.1 ? `${String(Math.round(s.kisaMm * 10) / 10).replace('.', ',')} mm` : 'ne';
  const red = (dt: string, dd: string): Sirovo => html`<div><dt>${dt}</dt><dd class="broj">${dd}</dd></div>`;
  const jadran = jadranskiKraj(lat, lon);
  const smjer = smjerOpis(s.vjetar, s.smjer, jadran);
  return html`
    <div class="sat-detalji">
      <p class="list__glavno">${stepeni(s.temp)}, ${opisVremena(s.kod).toLowerCase()}.</p>
      <p class="list__detalj">${vjetarRecenica(s.vjetar, s.udari, s.smjer, jadran)}.</p>
      <dl class="cinjenice">
        ${s.osjecaj !== undefined ? red('Osjećaj', stepeni(s.osjecaj)) : ''}
        ${red('Vjetar', smjer === 'tiho' ? 'tiho' : `${Math.round(s.vjetar)} km/h, ${smjer}`)}
        ${red('Udari', `do ${Math.round(s.udari)} km/h, ${jacinaUdara(s.udari)}`)}
        ${red('Kiša', s.kisaVjer >= PRAG_KISE ? `${kisa}, ${Math.round(s.kisaVjer)} %` : kisa)}
        ${(s.snijegCm ?? 0) >= 0.1 ? red('Snijeg', `${String(Math.round(s.snijegCm! * 10) / 10).replace('.', ',')} cm`) : ''}
        ${red('Vlaga', `${Math.round(s.vlaga)} %`)}
        ${red('Oblačnost', `${Math.round(s.oblaci)} %`)}
      </dl>
    </div>
  `;
}
