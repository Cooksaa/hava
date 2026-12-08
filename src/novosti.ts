import type { Novost } from './logic/novosti';

/*
 * Šta je novo, po verziji. Kratko, kako bi rekao komšija: šta se promijenilo za
 * onoga ko koristi aplikaciju, ne šta je promijenjeno u kodu.
 * Verzija bez stavki ovdje (sitna popravka) se u "Šta je novo" ne pokazuje.
 */
export const NOVOSTI: Novost[] = [
  {
    verzija: '1.6.0',
    stavke: [
      'Putujem i Planina sad koriste isti spoj dva modela kao početni ekran (ICON-2I i C-LAEF), pa je prognoza na putu i na vrhu preciznija.',
      'Pitaj Havu zna više: „Kakvo je vrijeme u BiH?“, „Hoće li padati snijeg u Sarajevu?“, „Kakvo će biti vrijeme sutra u Mostaru?“',
      'U 7 dana postotak kiše piše samo kad zaista pada nešto vrijedno spomena. Inače piše koliko će biti sunca.',
      'Minus kod temperature izgleda isto svuda.',
    ],
  },
  {
    verzija: '1.5.1',
    stavke: [
      'U detaljima sata piše koji vjetar puše (sjeverni, južni, jugoistočni…), u Hercegovini i bura ili jugo, i koliki su udari: „do 36 km/h, umjereni“.',
      'Bura u Mostaru se prepoznaje i kad puše pravo sa sjevera, niz Neretvu.',
    ],
  },
  {
    verzija: '1.5.0',
    stavke: [
      'Cijela BiH u jednoj rečenici (u kartici Putujem): „Sutra suho na sjeveru i u centralnoj Bosni, sunčano u Hercegovini.“ Uz to hladno jutro ili promjena vremena u narednim danima.',
      'Dodirni sat u prognozi za 24 sata: osjećaj, vjetar s udarima, kiša, vlaga i oblačnost.',
      'Smjer vjetra u svakom satu, i kad je slab.',
      'Suh dan u 7 dana pokazuje koliko će biti sunca.',
      'Dron: faza Mjeseca, kad izlazi i zalazi, uz zlatni i plavi sat.',
    ],
  },
  {
    verzija: '1.4.1',
    stavke: [
      'Dron: Hava prati i solarnu aktivnost (Kp). Kad je geomagnetna oluja, GPS zna lutati, pa upozori.',
      'Dron kaže najduži mirni period u danu, a ne samo prvi: „Sutra mirno od 9h do mraka.“',
      'Putujem: link na BIHAMK, za gužve na granicama, radove i zatvorene puteve.',
    ],
  },
  {
    verzija: '1.4.0',
    stavke: [
      'Preciznija prognoza: Hava sad spaja dva detaljna modela, talijanski ICON-2I i austrijski C-LAEF (mreža od 1 km). Na našim aerodromima to je oko 14 % manja greška u temperaturi i trećinu manje propuštene kiše.',
      'Snijeg: kad počinje, do kad i koliko napada, npr. „Snijeg večeras od 20h do sutra u 8h, napada ~13 cm.“ Uz to piše koliko je sigurno.',
      'Kad je dan dosta topliji ili hladniji nego inače, piše i to: „hladnije nego obično za početak decembra“.',
    ],
  },
  {
    verzija: '1.3.0',
    stavke: [
      'Havu možeš pitati i preko Ostrva na računaru: drži desni Ctrl i reci „Mogu li danas dići dron?“.',
      'Pitanje o dronu za drugo mjesto („Mogu li dići dron u Mostaru?“) sad gleda vjetar na visini i za to mjesto.',
      'Hava ima svoju stranicu: alemcoksa.com/aplikacije/hava. Odatle je možeš i preporučiti.',
    ],
  },
  {
    verzija: '1.2.0',
    stavke: [
      'Hava odgovara na pitanja jednom rečenicom: „Mogu li danas dići dron?“, „Pada li u Čapljini?“, „Kad da palim mašinu?“. Za sada preko adrese, a uskoro i glasom.',
      'Planina gleda stvarni izlazak i zalazak sunca.',
    ],
  },
  {
    verzija: '1.1.0',
    stavke: [
      'Prskanje voćnjaka i vinograda: kad je mirno i bez kiše 6 sati poslije.',
      'Roštilj i vani: kakvo je veče napolju.',
      'Planina: prognoza za vrh (Velež, Prenj, Čvrsnica, Bjelašnica…), ne za grad u dolini.',
      'Ispod aktivnosti „Uredi aktivnosti“: ostavi samo ono što ti treba.',
    ],
  },
  {
    verzija: '1.0.4',
    stavke: ['Widget koristi cijelu širinu i na Xiaomiju: rečenice se ne prelamaju prerano.'],
  },
  {
    verzija: '1.0.3',
    stavke: [],
  },
  {
    verzija: '1.0.2',
    stavke: ['Widget piše Havinim fontom, i č, ć, š, ž se konačno crtaju kako treba i na Xiaomiju.'],
  },
  {
    verzija: '1.0.1',
    stavke: ['Widget je ljepši: Havin font, veća temperatura, i slova č, ć, š, ž se crtaju kako treba.'],
  },
  {
    verzija: '1.0.0',
    stavke: [
      'Widget na početnom ekranu: temperatura, šta slijedi s kišom i veš, bez otvaranja aplikacije. Drži prst na praznom dijelu ekrana → Widgeti → Hava.',
      'Widget se osvježava sam, i kad Havu dugo ne otvaraš.',
    ],
  },
  {
    verzija: '0.9.1',
    stavke: ['„Danas od … do …“ sad uključuje i izmjerenu temperaturu, i kad model kaže drugačije.'],
  },
  {
    verzija: '0.9.0',
    stavke: [
      'Putujem: upiši kuda ideš i kad krećeš, pa vidiš kišu, snijeg, vjetar, maglu i poledicu duž puta, za čas kad ćeš tu biti.',
      'Put na mapi u bojama, preko radara, i službena upozorenja za krajeve kroz koje prolaziš.',
    ],
  },
  {
    verzija: '0.8.3',
    stavke: [
      'Ako nešto pukne, Hava to zapamti, a skroz dole se pojavi „Pošalji izvještaj o greškama“. Kopiraj i pošalji u Viber ili mailom.',
    ],
  },
  {
    verzija: '0.8.2',
    stavke: ['Popravljeno: dodir bilo gdje više ne otvara karticu Dron.'],
  },
  {
    verzija: '0.8.1',
    stavke: ['Tekst na mapi se lakše čita: imena sela više ne prolaze kroz naslov i legendu.'],
  },
  {
    verzija: '0.8.0',
    stavke: [
      'DJI zone za dron na mapi: aerodromi, stadioni i ostale zone, u bojama kao u DJI Fly. Dodirni zonu da vidiš šta znači.',
      'Kartica Dron kaže ako je tvoje mjesto u zoni. Mapa zona se otvara iz detalja drona.',
    ],
  },
  {
    verzija: '0.7.0',
    stavke: [
      'Dron: može li se danas dići, sat po sat u boji. Gleda vjetar na visini leta (80–120 m), udare, kišu i hladnoću.',
      'Izaberi svoj dron (DJI Lito 1, Mini, Air, Mavic, Neo…) ili upiši koliki vjetar izdrži.',
      'Zlatni i plavi sat za snimanje, jutro i veče.',
    ],
  },
  {
    verzija: '0.6.1',
    stavke: ['Popravljeno: kartica za uključivanje obavijesti se sad pokazuje pri dnu ekrana.'],
  },
  {
    verzija: '0.6.0',
    stavke: [
      'Radar na mapi: dugme gore, pored lupe, ili dodir na traku s kišom. Zadnji sat i sat unaprijed.',
      'Obavijesti za baš jaku kišu i vjetar, i kad je aplikacija zatvorena. Uključuju se pri dnu ekrana.',
    ],
  },
  {
    verzija: '0.5.2',
    stavke: [
      'Radar i mjerenja s aerodroma se osvježe svakih 5 minuta dok je aplikacija otvorena.',
      'Službena upozorenja svakih 15 minuta.',
      'Ova verzija je stigla sama: ažuriranje radi.',
    ],
  },
  {
    verzija: '0.5.1',
    stavke: ['Popravljeno ažuriranje: nove verzije sad stižu same, bez instaliranja APK-a.'],
  },
  {
    verzija: '0.5.0',
    stavke: [
      'Kiša s radara: kad je kiša blizu, ispod temperature piše kad počinje ili staje, s trakom za naredna 2 sata.',
      'Prvih pola sata je prilično tačno, dalje sve grublje. Poslije sat vremena piše samo „moguća“.',
      'Veš gleda i radar: ako kiša stiže u narednom satu, kaže da ne prostireš sad.',
    ],
  },
  {
    verzija: '0.4.1',
    stavke: [
      'Nove verzije stižu pouzdanije, i preko mobilnih podataka.',
      'Dodirni „Hava 0.4.1“ skroz dole: piše je li stigla nova verzija, a „Provjeri sad“ provjeri odmah.',
      'Povlačenje ekrana nadolje provjeri i novu verziju.',
    ],
  },
  {
    verzija: '0.4.0',
    stavke: [
      'Službena upozorenja zavoda (žuto, narandžasto, crveno) za kišu, vjetar i ostalo. Dodirni traku za cijeli tekst.',
      'Vjetar sa smjerom. U Hercegovini se zove kako treba: bura i jugo.',
      'U satima strelica i brzina vjetra kad puše.',
      'Kvalitet zraka ispod temperature, i upozori kad se uveče navuče smog.',
      'Kiša se crta lakše, telefon manje radi.',
    ],
  },
  {
    verzija: '0.3.1',
    stavke: ['Poslije ažuriranja ovdje piše šta je novo. Jednom, pa nestane.'],
  },
  {
    verzija: '0.3.0',
    stavke: [
      'Prognoza je tačnija. Glavni model je sad italijanski ICON-2I, koji kod nas najbolje pogađa.',
      'Gdje je blizu aerodrom, temperatura „sad“ je izmjerena, ne izračunata.',
      'Nebo je živo: kiša, snijeg, oblaci i zvijezde se kreću iza kartica.',
      'Povuci ekran nadolje i prognoza se osvježi.',
    ],
  },
];
