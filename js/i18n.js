// Testi nelle tre lingue. I numeri calcolati arrivano da meta.json tramite i segnaposto {…}: soglie, anni e quote comprese.
const IT = {
  titolo: 'Italia a strati', sotto: 'una colonna per ogni km²', sottoGrossa: 'una colonna ogni {g2} km²', di: 'di', cerca: 'Cerca un comune', metodo: 'Dati e metodo', chiudi: 'Chiudi', apriDett: 'Mostra i dettagli', chiudiDett: 'Nascondi i dettagli',
  descr: 'L’Italia come una colonna per ogni km²: forma, persone, luoghi mappati, edifici, luce notturna, aria e il territorio dove non abita nessuno.',
  carico: 'Carico la mappa…', errore: 'Questa pagina ha bisogno di WebGL2 e di un browser recente.', errRete: 'Non riesco a scaricare i dati. Controlla la connessione e ricarica la pagina.',
  errDati: 'I dati scaricati non sono leggibili o non sono coerenti fra loro. Ricarica la pagina.', perso: 'La grafica si è interrotta. Ricarica la pagina.',
  reset: 'Vista intera', zoomPiu: 'Avvicina', zoomMeno: 'Allontana', ruotaS: 'Ruota a sinistra', ruotaD: 'Ruota a destra', inclinaSu: 'Guarda più dall’alto', inclinaGiu: 'Guarda più di lato',
  aiuto: 'Trascina per spostare · tasto destro o due dita per ruotare · rotella per avvicinare · da vicino compaiono i comuni',
  tasti: 'Con la tastiera: frecce sinistra e destra per cambiare capitolo, Esc per chiudere la scheda. Con il fuoco sulla mappa: frecce per spostarla, + e − per avvicinare e allontanare, Invio per aprire la scheda della cella al centro. Con il mouse si ruota anche tenendo premuto Maiusc mentre si trascina.',
  mappa: 'Mappa', capitoli: 'Capitoli', lingua: 'Lingua', ordine: 'Ordine di lettura', statoCap: 'Capitolo {i} di {n}: {t}.',
  trovati: ['Nessun comune trovato', '1 comune', '{n} comuni'],
  cap: {
    forma: ['La forma', '{mt} m', 'è la quota mediana del territorio', 'Le persone stanno più in basso: metà dei residenti vive sotto i {mp} m, {sul.tm} del territorio. Sopra i {qm} m c’è {il.tmon} del territorio e {il.pmon} dei residenti.'],
    pop: ['Le persone', '{c}', 'del territorio basta a ospitare metà dei residenti', 'Ogni colonna è {col} del censimento {ac}: più è alta, più gente ci abita. {Il.v} del territorio non ha nemmeno un residente.'],
    luoghi: ['I luoghi', '{c}', 'del territorio raccoglie metà dei luoghi mappati', 'Negozi, bar e ristoranti, uffici, studi, alloggi: ciò che le mappe digitali hanno registrato (Overture Maps, {rl}) è ancora più concentrato delle persone. {Nel.asl} delle celle abitate non c’è nessun luogo mappato: sono celle con pochi residenti, dove vive in tutto {il.rsl} della popolazione. Non è un registro delle imprese.'],
    vol: ['Gli edifici', '{c}', 'del territorio regge metà del volume edificato', 'Case, ma anche capannoni, porti e raffinerie. Le grandi serre del Centro-Sud, che il satellite scambia per edifici, sono state tolte dove riconoscibili.'],
    luce: ['La luce', '{c}', 'del territorio emette metà della luce notturna', 'La luce è più sparsa degli edifici, e gli edifici delle persone. Strade, porti e impianti industriali restano accesi anche dove non abita nessuno, ma contano poco: da lì viene circa {il.lv} della luce. Il resto si allarga attorno ai centri abitati.'],
    aria: ['L’aria', '{pm10}', 'dei residenti respira in media più di {lue} µg/m³ di PM2,5', 'Le torri sono le persone, il colore è l’aria (media {pa}). {lue} µg/m³ è il limite europeo dal 2030; sopra i {oms} raccomandati dall’OMS {pm5f}.'],
    vuoto: ['Il vuoto', '{v}', 'del territorio, circa {vk} km², non ha residenti', 'Com’è fatto? Dipende da che cosa si guarda prima: la forma del terreno o ciò che lo copre. È una descrizione, non una spiegazione: {il.ab} del territorio con pendenza media oltre {il.pr}% è abitato.'],
  },
  pm5tutti: 'vivono praticamente tutti i residenti', pm5parte: 'vive {il.pm5} dei residenti', unKm: 'un km²',
  cursore: 'Mostra solo la parte più densa', tutto: 'tutto',
  griglia2: 'Su questo dispositivo la mappa usa celle di {g2} km² per restare fluida: i numeri del testo valgono per celle di 1 km².',
  vuotoGriglia: 'A questa risoluzione le celle del tutto senza residenti coprono {il.vg} del territorio.',
  frase: { pop: '{Il.p} dei residenti sta {sul.q} del territorio (circa {k} km²).', luoghi: '{Il.p} dei luoghi mappati sta {sul.q} del territorio (circa {k} km²).', vol: '{Il.p} del volume edificato sta {sul.q} del territorio (circa {k} km²).', luce: '{Il.p} della luce viene {dal.q} del territorio (circa {k} km²).' },
  conf: { luoghi: 'luoghi mappati', pop: 'persone', vol: 'edifici', luce: 'luce' },
  lettForma: 'Prima la forma', lettCop: 'Solo la copertura', tocca: 'Tocca una voce per isolarla sulla mappa.',
  coperture: { bosco: 'bosco', coltivi: 'coltivi', prati: 'prati e arbusti', costruito: 'costruito', roccia: 'roccia e neve', acqua: 'acqua' },
  motivi: { acqua: 'acqua e zone umide', costruito: 'costruito, senza residenti', quota: 'sopra i {qa} m', pendenza: 'ripido (pendenza media oltre {il.pr}%)', bosco: 'bosco', coltivi: 'coltivi', prati: 'prati e arbusti', roccia: 'roccia e neve' },
  leg: { forma: 'Copertura prevalente', pop: 'Residenti per km²', luoghi: 'Luoghi mappati per km²', vol: 'Milioni di m³ per km²', luce: 'Radianza, nW/cm²/sr', aria: 'PM2,5, µg/m³', vuoto: 'Com’è il territorio senza residenti' }, oltre: 'oltre', fino: 'fino a', senzaStima: 'senza stima',
  confini: 'Confini', conf2: { reg: 'Regioni', com: 'Comuni' }, comuniNota: 'I confini comunali compaiono avvicinando la mappa',
  cella: 'cella di 1 km²', cellaM: 'cella di {g2} km²', res: 'Residenti', resUff: 'Residenti (censimento {ac})', superficie: 'Superficie', anz: '65 anni e più', quota: 'Quota', pend: 'pendenza', edif: 'Edifici', luce: 'Luce', pm: 'PM2,5',
  motivo: 'Tipo di territorio', nd: 'n.d.', mln: 'mln m³', comune: 'comune', densita: 'Densità', abkm: 'ab./km²', italia: 'Italia {v}', vaiComune: 'Apri la scheda del comune', copia: 'Copia il collegamento', copiato: 'Collegamento copiato', unitaLuce: 'nW/cm²/sr', aiutoTocco: 'Tocca una colonna per i dati · un dito sposta · due dita ruotano e avvicinano', vuotoCom: 'territorio senza residenti',
  luoghi: 'Luoghi mappati', nessunLuogo: 'nessuno', ePiu: '{n} e più', senzaDato: 'senza dato',
};
const EN = {
  titolo: 'Italy in Layers', sotto: 'one column per km²', sottoGrossa: 'one column per {g2} km²', di: 'by', cerca: 'Find a municipality', metodo: 'Data and method', chiudi: 'Close', apriDett: 'Show details', chiudiDett: 'Hide details',
  descr: 'Italy as one column per km²: shape, people, mapped places, buildings, night light, air, and the land where nobody lives.',
  carico: 'Loading the map…', errore: 'This page needs WebGL2 and a recent browser.', errRete: 'The data could not be downloaded. Check your connection and reload the page.',
  errDati: 'The downloaded data cannot be read or do not match each other. Reload the page.', perso: 'The graphics stopped. Reload the page.',
  reset: 'Full view', zoomPiu: 'Zoom in', zoomMeno: 'Zoom out', ruotaS: 'Rotate left', ruotaD: 'Rotate right', inclinaSu: 'Look from higher up', inclinaGiu: 'Look more from the side',
  aiuto: 'Drag to move · right button or two fingers to rotate · wheel to zoom · municipalities appear up close',
  tasti: 'With the keyboard: left and right arrows change chapter, Esc closes the card. With focus on the map: arrow keys move it, + and − zoom, Enter opens the card of the cell at the centre. With the mouse you can also rotate by holding Shift while dragging.',
  mappa: 'Map', capitoli: 'Chapters', lingua: 'Language', ordine: 'Reading order', statoCap: 'Chapter {i} of {n}: {t}.',
  trovati: ['No municipality found', '1 municipality', '{n} municipalities'],
  cap: {
    forma: ['The shape', '{mt} m', 'is the median elevation of the land', 'People live lower down: half of the residents live below {mp} m, on {tm} of the land. Above {qm} m lie {tmon} of the land and {pmon} of the residents.'],
    pop: ['The people', '{c}', 'of the land is enough for half of the residents', 'Each column is {col} of the {ac} census: the taller it is, the more people live there. {v} of the land has not a single resident.'],
    luoghi: ['The places', '{c}', 'of the land holds half of the mapped places', 'Shops, bars and restaurants, offices, practices, places to stay: what digital maps have recorded (Overture Maps, {rl}) is even more concentrated than people. In {asl} of inhabited cells there is no mapped place: these are cells with few residents, home to {rsl} of the population in all. Read it as a map of what has been recorded, not as a business register.'],
    vol: ['The buildings', '{c}', 'of the land carries half of the built volume', 'Homes, but also warehouses, ports and refineries. The large greenhouses of central and southern Italy, which satellites mistake for buildings, were removed where recognisable.'],
    luce: ['The light', '{c}', 'of the land emits half of the light at night', 'Light is more spread out than buildings, and buildings more than people. Roads, ports and industrial plants stay lit even where nobody lives, but they count for little: about {lv} of the light comes from there. The rest spreads around settlements.'],
    aria: ['The air', '{pm10}', 'of residents breathe on average more than {lue} µg/m³ of PM2.5', 'Towers are people, colour is air ({pa} mean). {lue} µg/m³ is the EU limit from 2030; {pm5f} above the {oms} recommended by the WHO.'],
    vuoto: ['The void', '{v}', 'of the land, about {vk} km², has no residents', 'The classes depend on what you look at first: the shape of the ground or what covers it. They describe the land and do not explain why nobody lives there: {ab} of the land with a mean slope over {pr}% is inhabited.'],
  },
  pm5tutti: 'practically all residents live', pm5parte: '{pm5} of residents live', unKm: 'one km²',
  cursore: 'Show only the densest part', tutto: 'all',
  griglia2: 'On this device the map uses {g2} km² cells to stay smooth: the figures in the text refer to 1 km² cells.',
  vuotoGriglia: 'At this resolution, cells with no residents at all cover {vg} of the land.',
  frase: { pop: '{p} of residents live on {q} of the land (about {k} km²).', luoghi: '{p} of mapped places stand on {q} of the land (about {k} km²).', vol: '{p} of the built volume stands on {q} of the land (about {k} km²).', luce: '{p} of the light comes from {q} of the land (about {k} km²).' },
  conf: { luoghi: 'mapped places', pop: 'people', vol: 'buildings', luce: 'light' },
  lettForma: 'Shape first', lettCop: 'Cover only', tocca: 'Tap an item to isolate it on the map.',
  coperture: { bosco: 'forest', coltivi: 'cropland', prati: 'grass and shrubs', costruito: 'built-up', roccia: 'rock and snow', acqua: 'water' },
  motivi: { acqua: 'water and wetlands', costruito: 'built-up, no residents', quota: 'above {qa} m', pendenza: 'steep (mean slope over {pr}%)', bosco: 'forest', coltivi: 'cropland', prati: 'grass and shrubs', roccia: 'rock and snow' },
  leg: { forma: 'Prevailing land cover', pop: 'Residents per km²', luoghi: 'Mapped places per km²', vol: 'Million m³ per km²', luce: 'Radiance, nW/cm²/sr', aria: 'PM2.5, µg/m³', vuoto: 'What the land without residents is like' }, oltre: 'over', fino: 'up to', senzaStima: 'no estimate',
  confini: 'Boundaries', conf2: { reg: 'Regions', com: 'Municipalities' }, comuniNota: 'Municipal boundaries appear as you zoom in',
  cella: '1 km² cell', cellaM: '{g2} km² cell', res: 'Residents', resUff: 'Residents ({ac} census)', superficie: 'Area', anz: 'aged 65 and over', quota: 'Elevation', pend: 'slope', edif: 'Buildings', luce: 'Light', pm: 'PM2.5',
  motivo: 'Land type', nd: 'n/a', mln: 'mln m³', comune: 'municipality', densita: 'Density', abkm: 'per km²', italia: 'Italy {v}', vaiComune: 'Open the municipality card', copia: 'Copy link', copiato: 'Link copied', unitaLuce: 'nW/cm²/sr', aiutoTocco: 'Tap a column for its data · one finger moves · two fingers rotate and zoom', vuotoCom: 'land without residents',
  luoghi: 'Mapped places', nessunLuogo: 'none', ePiu: '{n} or more', senzaDato: 'no data',
};
const ES = {
  titolo: 'Italia por capas', sotto: 'una columna por cada km²', sottoGrossa: 'una columna por cada {g2} km²', di: 'de', cerca: 'Busca un municipio', metodo: 'Datos y método', chiudi: 'Cerrar', apriDett: 'Mostrar los detalles', chiudiDett: 'Ocultar los detalles',
  descr: 'Italia como una columna por cada km²: forma, personas, lugares mapeados, edificios, luz nocturna, aire y el territorio donde no vive nadie.',
  carico: 'Cargando el mapa…', errore: 'Esta página necesita WebGL2 y un navegador reciente.', errRete: 'No se han podido descargar los datos. Comprueba la conexión y recarga la página.',
  errDati: 'Los datos descargados no se pueden leer o no coinciden entre sí. Recarga la página.', perso: 'Los gráficos se han interrumpido. Recarga la página.',
  reset: 'Vista completa', zoomPiu: 'Acercar', zoomMeno: 'Alejar', ruotaS: 'Girar a la izquierda', ruotaD: 'Girar a la derecha', inclinaSu: 'Ver más desde arriba', inclinaGiu: 'Ver más de lado',
  aiuto: 'Arrastra para mover · botón derecho o dos dedos para girar · rueda para acercar · de cerca aparecen los municipios',
  tasti: 'Con el teclado: flechas izquierda y derecha para cambiar de capítulo, Esc para cerrar la ficha. Con el foco en el mapa: flechas para moverlo, + y − para acercar y alejar, Intro para abrir la ficha de la celda del centro. Con el ratón también se gira manteniendo pulsada Mayús mientras se arrastra.',
  mappa: 'Mapa', capitoli: 'Capítulos', lingua: 'Idioma', ordine: 'Orden de lectura', statoCap: 'Capítulo {i} de {n}: {t}.',
  trovati: ['Ningún municipio encontrado', '1 municipio', '{n} municipios'],
  cap: {
    forma: ['La forma', '{mt} m', 'es la altitud mediana del territorio', 'La gente vive más abajo: la mitad de los residentes vive por debajo de {mp} m, en el {tm} del territorio. Por encima de {qm} m están el {tmon} del territorio y el {pmon} de los residentes.'],
    pop: ['Las personas', '{c}', 'del territorio basta para la mitad de los residentes', 'Cada columna es {col} del censo de {ac}: cuanto más alta, más gente vive en él. El {v} del territorio no tiene ni un residente.'],
    luoghi: ['Los lugares', '{c}', 'del territorio reúne la mitad de los lugares mapeados', 'Tiendas, bares y restaurantes, oficinas, despachos, alojamientos: lo que los mapas digitales han registrado (Overture Maps, {rl}) está aún más concentrado que las personas. En el {asl} de las celdas habitadas no hay ningún lugar mapeado: son celdas con pocos residentes, donde vive en total el {rsl} de la población. No es un registro de empresas.'],
    vol: ['Los edificios', '{c}', 'del territorio sostiene la mitad del volumen edificado', 'Viviendas, pero también naves, puertos y refinerías. Los grandes invernaderos del centro y el sur, que el satélite confunde con edificios, se han quitado donde eran reconocibles.'],
    luce: ['La luz', '{c}', 'del territorio emite la mitad de la luz nocturna', 'La luz está más dispersa que los edificios, y los edificios más que las personas. Carreteras, puertos y plantas industriales siguen encendidos incluso donde no vive nadie, pero pesan poco: de allí viene cerca del {lv} de la luz. El resto se extiende alrededor de los núcleos habitados.'],
    aria: ['El aire', '{pm10}', 'de los residentes respira de media más de {lue} µg/m³ de PM2,5', 'Las torres son las personas, el color es el aire (media {pa}). {lue} µg/m³ es el límite europeo desde 2030; por encima de los {oms} que recomienda la OMS {pm5f}.'],
    vuoto: ['El vacío', '{v}', 'del territorio, unos {vk} km², no tiene residentes', '¿Cómo es? Depende de qué se mire primero: la forma del terreno o lo que lo cubre. Es una descripción, no una explicación: el {ab} del territorio con pendiente media superior al {pr}% está habitado.'],
  },
  pm5tutti: 'viven prácticamente todos los residentes', pm5parte: 'vive el {pm5} de los residentes', unKm: 'un km²',
  cursore: 'Mostrar solo la parte más densa', tutto: 'todo',
  griglia2: 'En este dispositivo el mapa usa celdas de {g2} km² para ir fluido: las cifras del texto valen para celdas de 1 km².',
  vuotoGriglia: 'A esta resolución, las celdas sin ningún residente cubren el {vg} del territorio.',
  frase: { pop: 'El {p} de los residentes está en el {q} del territorio (unos {k} km²).', luoghi: 'El {p} de los lugares mapeados está en el {q} del territorio (unos {k} km²).', vol: 'El {p} del volumen edificado está en el {q} del territorio (unos {k} km²).', luce: 'El {p} de la luz viene del {q} del territorio (unos {k} km²).' },
  conf: { luoghi: 'lugares mapeados', pop: 'personas', vol: 'edificios', luce: 'luz' },
  lettForma: 'Primero la forma', lettCop: 'Solo la cobertura', tocca: 'Toca un elemento para aislarlo en el mapa.',
  coperture: { bosco: 'bosque', coltivi: 'cultivos', prati: 'prados y matorral', costruito: 'construido', roccia: 'roca y nieve', acqua: 'agua' },
  motivi: { acqua: 'agua y humedales', costruito: 'construido, sin residentes', quota: 'por encima de {qa} m', pendenza: 'empinado (pendiente media superior al {pr}%)', bosco: 'bosque', coltivi: 'cultivos', prati: 'prados y matorral', roccia: 'roca y nieve' },
  leg: { forma: 'Cobertura predominante', pop: 'Residentes por km²', luoghi: 'Lugares mapeados por km²', vol: 'Millones de m³ por km²', luce: 'Radiancia, nW/cm²/sr', aria: 'PM2,5, µg/m³', vuoto: 'Cómo es el territorio sin residentes' }, oltre: 'más de', fino: 'hasta', senzaStima: 'sin estimación',
  confini: 'Límites', conf2: { reg: 'Regiones', com: 'Municipios' }, comuniNota: 'Los límites municipales aparecen al acercar el mapa',
  cella: 'celda de 1 km²', cellaM: 'celda de {g2} km²', res: 'Residentes', resUff: 'Residentes (censo de {ac})', superficie: 'Superficie', anz: '65 años y más', quota: 'Altitud', pend: 'pendiente', edif: 'Edificios', luce: 'Luz', pm: 'PM2,5',
  motivo: 'Tipo de territorio', nd: 'n.d.', mln: 'mill. m³', comune: 'municipio', densita: 'Densidad', abkm: 'hab./km²', italia: 'Italia {v}', vaiComune: 'Abrir la ficha del municipio', copia: 'Copiar el enlace', copiato: 'Enlace copiado', unitaLuce: 'nW/cm²/sr', aiutoTocco: 'Toca una columna para ver sus datos · un dedo mueve · dos dedos giran y acercan', vuotoCom: 'territorio sin residentes',
  luoghi: 'Lugares mapeados', nessunLuogo: 'ninguno', ePiu: '{n} o más', senzaDato: 'sin dato',
};
export const LINGUE = { it: IT, en: EN, es: ES };
const LOCALI = { it: 'it-IT', en: 'en-GB', es: 'es-ES' };
const ARTICOLI = { nel: ['nel ', 'nell’', 'nello '], Nel: ['Nel ', 'Nell’', 'Nello '], il: ['il ', 'l’', 'lo '], Il: ['Il ', 'L’', 'Lo '], sul: ['sul ', 'sull’', 'sullo '], dal: ['dal ', 'dall’', 'dallo '], al: ['al ', 'all’', 'allo '] };

// In italiano l'articolo dipende da come si legge il numero: l'1,9%, l'80%, lo 0,7%, il 44%.
function conArticolo(forma, testo) {
  const n = Math.floor(parseFloat(testo.replace(/\./g, '').replace(',', '.')));
  const tipo = n === 0 ? 2 : (n === 1 || n === 8 || n === 11 || (n >= 80 && n <= 89)) ? 1 : 0;
  return ARTICOLI[forma][tipo] + testo;
}

export const riempi = (s, v) => s.replace(/\{(?:(\w+)\.)?(\w+)\}/g, (tutto, forma, k) => {
  if (!(k in v)) return tutto;
  return forma ? conArticolo(forma, String(v[k])) : v[k];
});

export function formati(lingua) {
  const nf = dec => new Intl.NumberFormat(LOCALI[lingua], { minimumFractionDigits: dec, maximumFractionDigits: dec, useGrouping: 'always' });
  const f = [nf(0), nf(1), nf(2)];
  return {
    n: (x, dec = 0) => f[dec].format(x),
    mese: iso => new Intl.DateTimeFormat(LOCALI[lingua], { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(iso.slice(0, 10) + 'T00:00:00Z')),
    pct: (x, dec) => f[dec ?? (x * 100 < 9.95 ? 1 : 0)].format(x * 100) + '%',
  };
}

// I numeri che i testi citano, letti da meta.json e formattati nella lingua: nessuno è scritto a mano nei testi.
// passo è il lato della cella disegnata in km (1, oppure 2 sulla griglia dei telefoni lenti).
const MIGLIAIA = 1000, QUASI_TUTTI = .995;
export function numeri(T, f, m, passo = 1) {
  const s = m.soglie, sopra = soglia => {
    const q = m.pm_sopra[String(soglia)];
    if (q == null) throw new Error(`pm_sopra senza la soglia ${soglia}`);
    return q;
  };
  const n = {
    mt: f.n(m.quota_mediana_terra), mp: f.n(m.quota_mediana_persone), tm: f.pct(m.terra_sotto_mediana), qm: f.n(s.quota_montagna),
    tmon: f.pct(m.terra_sopra_montagna), pmon: f.pct(m.sopra_montagna), v: f.pct(m.vuoto_quota), vk: f.n(Math.round(m.vuoto_km2 / MIGLIAIA) * MIGLIAIA),
    pm10: f.pct(sopra(s.pm_limite_ue)), pm5: f.pct(sopra(s.pm_guida_oms)), lue: f.n(s.pm_limite_ue), oms: f.n(s.pm_guida_oms), pa: `${s.pm_anni[0]}–${s.pm_anni[1]}`,
    lv: f.pct(m.luce_da_vuoto, 0), ab: f.pct(m.abitato.pendenza), qa: f.n(s.quota_alta), pr: f.n(s.pend_ripida), ac: String(s.anni.censimento),
    asl: f.pct(m.luoghi.abitate_senza), rsl: f.pct(m.luoghi.residenti_senza), rl: f.mese(m.luoghi.release),
    g: f.n(passo), g2: f.n(passo * passo), col: passo > 1 ? `${f.n(passo * passo)} km²` : T.unKm,
  };
  n.pm5f = riempi(sopra(s.pm_guida_oms) > QUASI_TUTTI ? T.pm5tutti : T.pm5parte, n);
  return n;
}

// Le etichette delle classi del territorio, con le soglie al loro posto.
export const classi = (T, n) => Object.fromEntries(Object.entries(T.motivi).map(([k, s]) => [k, riempi(s, n)]));

// Le etichette delle classi dei luoghi, ricavate dalle soglie: [1, 5, 20] -> nessuno, 1–4, 5–19, 20 e più.
export const classiLuoghi = (T, soglie) => [T.nessunLuogo, ...soglie.map((da, i) => i < soglie.length - 1 ? `${da}–${soglie[i + 1] - 1}` : riempi(T.ePiu, { n: da }))];

export function scegliLingua() {
  const p = new URLSearchParams(location.search).get('lang');
  if (p && Object.hasOwn(LINGUE, p)) return p;
  return 'en';   // English unless the link asks for another language (?lang=it, ?lang=es)
}
