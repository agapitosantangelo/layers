// Italia a strati: avvio, stato, transizioni, selezione.
import { carica, riduci, curve } from './data.js';
import { creaMotore, onda } from './gl.js';
import { creaCamera, comandi, FOV } from './camera.js';
import { STRATI, ORDINE, MOTIVI, COPERTURE, altezze, creaColori, rgb01 } from './strati.js';
import { LINGUE, formati, scegliLingua, numeri, classi, classiLuoghi, riempi } from './i18n.js';
import { creaPannello, LUOGHI_CLASSI } from './pannello.js';
import { disegnaMetodo } from './metodo.js';
import { el, svuota } from './dom.js';
import { mascheraConfini } from './confini.js';

const DURATA_MS = 1600, BASE_KM = 6, DIST_PIENA = 1500, ALT_MIN = .08, MARGINE = 1.05, PASSO_RAGGIO = .35, ALTEZZA_MAX = 200, MAX_RISULTATI = 8;
const LARGHEZZA_STRETTA = 900;                            // sotto questa larghezza i comandi in alto coprono tutta la riga: la mappa deve starne sotto
const ALTEZZA_PER_DETTAGLIO = '(min-height: 621px)';      // sugli schermi più bassi il dettaglio parte chiuso: resta la sintesi
const ALFA_PIENA = 255, ATTESA_ANNUNCIO_MS = 500, MARGINE_PUNTA = 14, ZOOM_TASTO = .7, GIRO_TASTO = .35, INCLINA_TASTO = .12, DIST_COMUNE_MIN = 150, PASSO_GROSSO = 2;
// nomi delle città nelle altre lingue (dove non c'è, resta l'italiano)
const NOMI_CITTA = { en: { Torino: 'Turin', Milano: 'Milan', Venezia: 'Venice', Genova: 'Genoa', Firenze: 'Florence', Roma: 'Rome', Napoli: 'Naples' },
  es: { Torino: 'Turín', Milano: 'Milán', Venezia: 'Venecia', Genova: 'Génova', Firenze: 'Florencia', Napoli: 'Nápoles' } };
const CITTA = ['Torino', 'Milano', 'Venezia', 'Genova', 'Bologna', 'Firenze', 'Roma', 'Napoli', 'Bari', 'Palermo', 'Cagliari', 'Catania'];
const LINEA = { giorno: '#16181d', notte: '#ffffff' }, ALONE = { giorno: '#f6f3ea', notte: '#05070c' };
const FRECCE = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };
const $ = id => document.getElementById(id);
// Chiave di ricerca: senza accenti, e con apostrofi (dritti o tipografici) e trattini letti come spazi.
const chiaveRicerca = s => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[’'`´\-]/g, ' ').replace(/\s+/g, ' ').trim();
const movimentoRidotto = matchMedia('(prefers-reduced-motion: reduce)');
const quieto = () => movimentoRidotto.matches;
const tattile = matchMedia('(pointer: coarse)').matches;
// Strato, comune e lingua stanno nell'indirizzo, così un collegamento riapre la stessa vista. null toglie il parametro.
function indirizzo(valori) {
  const u = new URL(location.href);
  for (const [k, v] of Object.entries(valori)) if (v == null) u.searchParams.delete(k); else u.searchParams.set(k, v);
  history.replaceState(null, '', u);
}

async function avvia() {
  const pieni = await carica();
  const stretto = matchMedia('(max-width: 760px)').matches;
  const debole = (navigator.deviceMemory || 8) < 4 || (navigator.hardwareConcurrency || 8) < 6;
  const forzata = new URLSearchParams(location.search).get('griglia') === String(PASSO_GROSSO);   // per provare la griglia dei telefoni lenti
  const d = forzata || (stretto && debole) ? riduci(pieni, PASSO_GROSSO) : pieni;
  d.curve = curve(d);
  const m = d.meta, ITALIA_KM = { x: pieni.w, z: pieni.h };              // la griglia piena ha celle da 1 km
  // quanta parte del territorio sta in celle disegnate del tutto senza residenti (a 2 km sono molte meno che a 1 km)
  const quotaVuota = d.area.reduce((somma, a, i) => somma + (d.popTot[i] ? 0 : a), 0) / m.terra_km2;
  const st = { strato: ORDINE[0], da: ORDINE[0], T: 1, t0: 0, parte: 100, lettura: 'forma', solo: 0, soloCop: 0, scheda: null, hover: -1, aperto: matchMedia(ALTEZZA_PER_DETTAGLIO).matches,
    lingua: scegliLingua(), manuale: false, pieno: 1, confini: { reg: true, com: true } };
  const numeriOra = () => ({ ...numeri(T, f, m, d.passo), vg: f.pct(quotaVuota) });
  let T = LINGUE[st.lingua], f = formati(st.lingua), N = numeriOra(), Tc = classi(T, N), Tl = classiLuoghi(T, LUOGHI_CLASSI), attesa = false, ultimo = 0, puntatore = null, timerAnnuncio = 0;
  const avvisa = chiave => { const a = $('avviso'); a.textContent = T[chiave]; a.classList.add('errore'); a.hidden = false; };
  const tela = $('scena'), motore = creaMotore(tela, d, mascheraConfini(d), () => avvisa('perso')), colori = creaColori(d);
  const cam = creaCamera({ x: ITALIA_KM.x * .6, z: ITALIA_KM.z * .6 });
  cam.quieto = quieto(); movimentoRidotto.addEventListener('change', e => { cam.quieto = e.matches; });
  const H = {}, C = {};
  for (const k of ORDINE) { H[k] = altezze(d, k); C[k] = colori[k](); motore.strato(k, H[k], C[k]); }
  H.mix = new Float32Array(d.n); C.mix = new Uint8Array(d.n * 4); motore.strato('mix', H.mix, C.mix);
  motore.coppia(st.da, st.strato);
  const scelti = new Uint8Array(d.n);
  const xz = i => [(d.col[i] + .5) * d.passo - d.w * d.passo / 2, (d.row[i] + .5) * d.passo - d.h * d.passo / 2];
  // Avvicinandosi le colonne si abbassano, altrimenti le città diventano muri che coprono tutto.
  const scalaAlt = () => Math.min(1, Math.max(ALT_MIN, cam.ora.d / DIST_PIENA));
  // Il cursore lascia in piedi le celle con alfa sotto questa soglia (stessa regola di data.js e dello shader).
  const taglio = () => st.parte < 100 ? Math.ceil(st.parte * ALFA_PIENA / 100) : ALFA_PIENA + 1;
  // Altezza di una colonna come la disegna lo shader: onda della transizione e taglio del cursore compresi.
  function altezza(i, tg = taglio()) {
    const k = i * 4 + 3;
    if (st.T >= 1) return st.parte < 100 && C[st.strato][k] >= tg ? 0 : H[st.strato][i] * scalaAlt();
    const t = onda(d, i, st.T), a = C[st.da][k] + (C[st.strato][k] - C[st.da][k]) * t;
    return st.parte < 100 && a >= tg - .5 ? 0 : (H[st.da][i] + (H[st.strato][i] - H[st.da][i]) * t) * scalaAlt();
  }
  // Annunci per i lettori di schermo: una sola regione, aggiornata con un piccolo ritardo.
  const annuncia = testo => { clearTimeout(timerAnnuncio); timerAnnuncio = setTimeout(() => { $('stato').textContent = testo; }, ATTESA_ANNUNCIO_MS); };

  // ---------- disegno
  const richiedi = () => { if (!attesa) { attesa = true; requestAnimationFrame(fotogramma); } };
  function fotogramma(ora) {
    attesa = false;
    const dt = Math.min(.05, (ora - ultimo) / 1000 || 0); ultimo = ora;
    let ancora = cam.passo(dt);
    if (st.T < 1) { st.T = Math.min(1, (ora - st.t0) / DURATA_MS); ancora = true; }
    const S = STRATI[st.strato], notte = st.strato === 'luce';
    motore.disegna(cam.vp, { t: st.T, alt: scalaAlt(), cut: st.parte < 100 ? (taglio() - .5) / ALFA_PIENA : 1, base: BASE_KM, hover: st.hover,
      pieno: st.pieno + (S.pieno - st.pieno) * st.T, dim: rgb01(S.dim), acc: rgb01(S.acc),
      linea: rgb01(notte ? LINEA.notte : LINEA.giorno), alone: rgb01(notte ? ALONE.notte : ALONE.giorno), conf: [+st.confini.reg, +st.confini.com] });
    etichette.forEach(posa);
    if (ancora) richiedi();
  }

  // Tempo di disegno misurato con una lettura sincrona dal buffer (solo con ?debug).
  function tempi(n = 40) {
    const gl = motore.gl, px = new Uint8Array(4), ms = [];
    for (let k = 0; k < n; k++) {
      cam.ruota(.01, 0); cam.passo(.05);
      const t = performance.now();
      fotogramma(t);
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
      ms.push(performance.now() - t);
    }
    ms.sort((x, y) => x - y);
    return { mediana: +ms[n >> 1].toFixed(1), p90: +ms[Math.floor(n * .9)].toFixed(1), colonne: d.n };
  }

  // ---------- capitoli
  function congela() {
    const hA = H[st.da], hB = H[st.strato], cA = C[st.da], cB = C[st.strato];
    for (let i = 0; i < d.n; i++) {
      const t = onda(d, i, st.T);
      H.mix[i] = hA[i] + (hB[i] - hA[i]) * t;
      for (let k = i * 4; k < i * 4 + 4; k++) C.mix[k] = cA[k] + (cB[k] - cA[k]) * t;
    }
    motore.strato('mix', H.mix, C.mix);
    st.pieno += (STRATI[st.strato].pieno - st.pieno) * st.T;
    st.da = 'mix';
  }
  function vai(nome) {
    if (!nome || nome === st.strato) return;
    if (st.T < 1) congela(); else { st.da = st.strato; st.pieno = STRATI[st.strato].pieno; }
    Object.assign(st, { strato: nome, T: quieto() ? 1 : 0, t0: performance.now(), parte: 100 });
    if (st.scheda?.i != null) st.scheda = schedaCella(st.scheda.i);       // la riga sul tipo di territorio vale solo nel capitolo del vuoto
    motore.coppia(st.da, nome);
    document.body.classList.toggle('notte', nome === 'luce'); $('punta').hidden = true;
    if (!st.manuale) cam.vai(vista(nome), quieto());
    indirizzo({ s: nome === ORDINE[0] ? null : nome });
    testi(); richiedi();
    annuncia(`${riempi(T.statoCap, { i: ORDINE.indexOf(nome) + 1, n: ORDINE.length, t: T.cap[nome][0] })} ${pannello.numero(nome, T, f, N)} ${riempi(T.cap[nome][2], N)}.`);
  }
  function ridipingi(nome, opzioni) {
    C[nome] = colori[nome](opzioni);
    motore.strato(nome, null, C[nome]);
    testi(); richiedi();
  }
  const az = {
    vai,
    taglio(frase) { if (frase) annuncia(frase); richiedi(); },
    lettura(id) { st.lettura = id; st.solo = 0; if (st.scheda?.i != null) st.scheda = schedaCella(st.scheda.i); ridipingi('vuoto', { lettura: st.lettura, solo: 0 }); },
    solo(k) { st.solo = st.solo === k ? 0 : k; ridipingi('vuoto', { lettura: st.lettura, solo: st.solo }); },
    soloCop(k) { st.soloCop = st.soloCop === k ? 0 : k; ridipingi('forma', { solo: st.soloCop }); },
    comune: id => { campo.value = indiceNomi[id]?.etichetta || ''; scegliComune(id); },
    copia(b) {
      const fatto = () => { b.textContent = T.copiato; setTimeout(() => { b.textContent = T.copia; }, 1800); annuncia(T.copiato); };
      if (navigator.share && matchMedia('(pointer: coarse)').matches) navigator.share({ title: document.title, url: location.href }).catch(() => {});
      else navigator.clipboard?.writeText(location.href).then(fatto, () => {});
    },
    chiudiScheda() { indirizzo({ c: null }); st.scheda = null; scelti.fill(0); motore.selezione(scelti); testi(); richiedi(); },
    piega() { st.aperto = !st.aperto; testi(); },         // la mappa si riadatta da sola: la finestra cambia altezza
  };
  const pannello = creaPannello($('capitolo'), $('scheda'), d, st, az);

  // ---------- camera
  function vista(nome) {
    const c = STRATI[nome].cam, tan = Math.tan(FOV / 2), lx = 1 - Math.abs(cam.shiftX), ly = liberoY;
    const dV = ITALIA_KM.z * Math.sin(c.el) / (2 * tan * ly), dH = ITALIA_KM.x / (2 * tan * (cam.w / cam.h) * lx);
    return { x: c.x, z: c.z, az: c.az, el: c.el, d: Math.max(dV, dH) * MARGINE };
  }
  // Il centro della parte di mappa non coperta dalla finestra dei dati: lì guarda la camera e lì sta il mirino della tastiera.
  const centro = () => [(1 + cam.shiftX) / 2 * cam.w, (1 - cam.shiftY) / 2 * cam.h];
  let misurata = false, liberoY = 1;                      // liberoY: quanta parte dell'altezza resta alla mappa fra i comandi in alto e la finestra in basso
  function misura() {
    const w = tela.clientWidth, h = tela.clientHeight, r = $('pannello').getBoundingClientRect(), basso = r.width > w * .9;
    cam.w = w; cam.h = h;
    cam.shiftX = basso ? 0 : r.right / w;
    const sotto = basso ? h - r.top : 0, sopra = w < LARGHEZZA_STRETTA ? Math.max($('confini').getBoundingClientRect().bottom, $('testata').getBoundingClientRect().bottom) : 0;
    cam.shiftY = (sotto - sopra) / h; liberoY = 1 - (sotto + sopra) / h;
    motore.misura(w, h, Math.min(devicePixelRatio || 1, 2));
    document.documentElement.style.setProperty('--dock', `${Math.round(h - r.top)}px`);   // i comandi e la scheda stanno sopra la finestra
    const [cx, cy] = centro(); $('mirino').style.left = cx + 'px'; $('mirino').style.top = cy + 'px';
    // la prima volta la camera va subito al suo posto; poi, se la finestra dei dati cambia altezza, ci arriva con calma
    if (!st.manuale) cam.vai(vista(st.strato), !misurata || quieto());
    misurata = true;
    richiedi();
  }

  // ---------- selezione
  function colpisci(px, py) {
    const { o, v } = cam.raggio(px, py);
    if (v[1] > -1e-4) return -1;
    const tg = taglio(), mx = d.w * d.passo / 2, mz = d.h * d.passo / 2, fine = o[1] / -v[1];
    const prova = t => {
      const c = Math.floor((o[0] + v[0] * t + mx) / d.passo), r = Math.floor((o[2] + v[2] * t + mz) / d.passo);
      if (c < 0 || r < 0 || c >= d.w || r >= d.h) return -1;
      const i = d.indice[r * d.w + c];
      return i >= 0 && o[1] + v[1] * t <= altezza(i, tg) + .02 ? i : -1;
    };
    for (let t = Math.max(0, (o[1] - ALTEZZA_MAX) / -v[1]); t < fine; t += d.passo * PASSO_RAGGIO) { const i = prova(t); if (i >= 0) return i; }
    return prova(fine);
  }
  const classeLuoghi = i => LUOGHI_CLASSI.filter(soglia => d.luoghiTot[i] >= soglia).length;
  function schedaCella(i) {
    const u = m.unita, pop = d.popTot[i];
    return { tipo: 'cella', i, com: d.com[i] - 1, nome: d.nomi[d.com[i] - 1] || '—', regione: d.regioni[d.reg[d.com[i] - 1]], pop, anz: d.old[i] === 255 ? null : d.old[i], quota: d.quota[i] - u.quota, pend: d.pend[i],
      vol: d.volTot[i] * u.vol / 1e6, luce: d.senzaLuce[i] ? null : d.luce[i] / u.luce, luoghi: classeLuoghi(i), pm: d.pm[i] / u.pm, cop: COPERTURE[d.dom[i]][0],
      classe: pop === 0 && st.strato === 'vuoto' ? MOTIVI[d[st.lettura][i]][0] : null };
  }
  function scegliCella(i) {
    scelti.fill(0);
    if (i < 0) return az.chiudiScheda();
    scelti[i] = 1; motore.selezione(scelti); indirizzo({ c: null });
    st.scheda = schedaCella(i); testi(); richiedi();
    annuncia(`${st.scheda.nome}, ${d.passo > 1 ? riempi(T.cellaM, N) : T.cella}: ${T.res.toLowerCase()} ${f.n(st.scheda.pop)}.`);
  }
  // La scheda del comune usa i dati ufficiali di comuni.json: non somma le celle, che seguono il confine solo a un chilometro.
  function scegliComune(id) {
    const c = d.comuni;
    if (!(id >= 0 && id < c.nomi.length)) return;
    scelti.fill(0);
    let quante = 0;
    for (let i = 0; i < d.n; i++) if (d.com[i] === id + 1) { scelti[i] = 1; quante++; }
    if (!quante) {                                       // comune senza una cella propria: si accende quella in cui cade il suo centro
      const col = Math.floor(c.cx[id] / d.passo), riga = Math.floor(c.cy[id] / d.passo), i = col >= 0 && riga >= 0 && col < d.w && riga < d.h ? d.indice[riga * d.w + col] : -1;
      if (i >= 0) scelti[i] = 1;
    }
    motore.selezione(scelti);
    st.scheda = { tipo: 'comune', id, nome: c.nomi[id], regione: c.regioni[c.reg[id]], pop: c.pop[id], km2: c.km2[id], vuoto: c.vuoto[id] };
    indirizzo({ c: indiceNomi[id].etichetta });
    st.manuale = true; $('punta').hidden = true;
    cam.vai({ x: c.cx[id] - d.w * d.passo / 2, z: c.cy[id] - d.h * d.passo / 2, d: Math.max(DIST_COMUNE_MIN, Math.sqrt(c.km2[id]) * 16), el: .8 }, quieto());
    testi(); richiedi();
    annuncia(`${c.nomi[id]}, ${T.comune}: ${riempi(T.resUff, N).toLowerCase()} ${f.n(c.pop[id])}.`);
  }
  function suggerimento(i, px, py) {
    const p = $('punta');
    if (i < 0) { p.hidden = true; return; }
    const u = m.unita, s = st.strato, pop = d.popTot[i];
    const valore = { forma: `${f.n(d.quota[i] - u.quota)} m`, pop: `${f.n(pop)} ${T.res.toLowerCase()}`, luoghi: `${T.luoghi.toLowerCase()}: ${Tl[classeLuoghi(i)]}`, vol: `${f.n(d.volTot[i] * u.vol / 1e6, 2)} ${T.mln}`,
      luce: d.senzaLuce[i] ? T.senzaDato : f.n(d.luce[i] / u.luce, 1), aria: d.pm[i] ? `${f.n(d.pm[i] / u.pm, 1)} µg/m³` : T.nd, vuoto: pop ? `${f.n(pop)} ${T.res.toLowerCase()}` : Tc[MOTIVI[d[st.lettura][i]][0]] }[s];
    svuota(p).append(el('b', { text: d.nomi[d.com[i] - 1] || '' }), ' ' + valore);
    p.hidden = false;
    // vicino al bordo destro il riquadro passa a sinistra del puntatore; in alto e in basso resta dentro lo schermo
    const largo = p.offsetWidth, alto = p.offsetHeight, aSinistra = px + MARGINE_PUNTA + largo > innerWidth;
    p.style.left = (aSinistra ? px - MARGINE_PUNTA - largo : px + MARGINE_PUNTA) + 'px';
    p.style.top = Math.min(innerHeight - alto - 4, Math.max(4, py - alto / 2)) + 'px';
  }
  comandi(tela, cam, {
    muovi() { st.manuale = true; $('punta').hidden = true; document.body.classList.add('usata'); richiedi(); },
    tocco: (x, y) => { document.body.classList.add('usata'); scegliCella(colpisci(x, y)); },
    passaggio(x, y) {
      puntatore = x == null ? null : [x, y];
      requestAnimationFrame(() => {
        const i = puntatore ? colpisci(...puntatore) : -1;
        if (i !== st.hover) { st.hover = i; richiedi(); }
        suggerimento(i, ...(puntatore || [0, 0]));
      });
    },
  });
  // Con la tastiera: frecce per spostare, + e − per la distanza, Invio per la cella sotto il mirino.
  tela.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;          // le scorciatoie del browser (zoom della pagina, cronologia) restano sue
    if (FRECCE[e.key]) cam.sposta(...FRECCE[e.key]);
    else if (e.key === '+' || e.key === '=') cam.zoom(ZOOM_TASTO);
    else if (e.key === '-' || e.key === '_') cam.zoom(1 / ZOOM_TASTO);
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); scegliCella(colpisci(...centro())); return; }
    else return;
    e.preventDefault(); e.stopPropagation();
    st.manuale = true; $('punta').hidden = true; richiedi();
  });

  // ---------- etichette delle città
  const strato$ = $('etichette');
  const etichette = CITTA.map(nome => {
    const id = d.nomi.indexOf(nome);
    let migliore = -1;
    for (let i = 0; i < d.n; i++) if (d.com[i] === id + 1 && (migliore < 0 || d.pop[i] > d.pop[migliore])) migliore = i;
    return migliore < 0 ? null : { i: migliore, nome, nodo: strato$.appendChild(el('span', { text: nome })) };
  }).filter(Boolean);
  function posa({ i, nodo }) {
    const [x, z] = xz(i), p = cam.schermo(x, altezza(i), z);
    nodo.style.display = p ? '' : 'none';
    if (p) nodo.style.transform = `translate(${p[0].toFixed(1)}px,${p[1].toFixed(1)}px) translate(-50%,-135%)`;
  }

  // ---------- ricerca: tutti i comuni, anche quelli che non hanno una cella propria
  // i comuni omonimi (pochi) si distinguono con la regione
  const volte = d.comuni.nomi.reduce((quanti, n) => quanti.set(n, (quanti.get(n) || 0) + 1), new Map());
  const indiceNomi = d.comuni.nomi.map((n, id) => ({ id, n, k: chiaveRicerca(n), etichetta: volte.get(n) > 1 ? `${n} (${d.regioni[d.reg[id]]})` : n }));
  const lista = $('risultati'), campo = $('cerca'), esito = $('esito');
  let trovati = [], attiva = -1, nessuno = false;
  function mostra() {
    // mousedown fermato perché il campo non perda il fuoco; la scelta parte dal click, così al tocco l'elenco si può scorrere
    svuota(lista).append(...trovati.map((c, j) => el('li', { id: 'r' + j, role: 'option', 'aria-selected': String(j === attiva), class: j === attiva ? 'on' : '', text: c.etichetta,
      onmousedown: e => e.preventDefault(), onclick: () => scegli(j) })), ...(nessuno ? [el('li', { class: 'vuoto', role: 'presentation', text: T.trovati[0] })] : []));
    lista.querySelector('.on')?.scrollIntoView({ block: 'nearest' });
    lista.hidden = !trovati.length && !nessuno;
    campo.setAttribute('aria-expanded', String(trovati.length > 0));
    if (attiva >= 0) campo.setAttribute('aria-activedescendant', 'r' + attiva); else campo.removeAttribute('aria-activedescendant');
  }
  function chiudiLista() { trovati = []; attiva = -1; nessuno = false; mostra(); }
  function cerca() {
    const q = chiaveRicerca(campo.value);
    if (q.length < 2) { chiudiLista(); esito.textContent = ''; return; }
    const inizio = indiceNomi.filter(c => c.k.startsWith(q)), dentro = indiceNomi.filter(c => !c.k.startsWith(q) && c.k.includes(q)), quanti = inizio.length + dentro.length;
    trovati = [...inizio.sort((a, b) => a.k.length - b.k.length), ...dentro].slice(0, MAX_RISULTATI); attiva = -1; nessuno = !quanti;
    mostra();
    esito.textContent = quanti ? riempi(T.trovati[quanti === 1 ? 1 : 2], { n: f.n(quanti) }) : T.trovati[0];
  }
  function scegli(j) {
    const c = trovati[j];
    if (!c) return;
    campo.value = c.etichetta; chiudiLista(); scegliComune(c.id);
  }
  campo.addEventListener('input', cerca);
  campo.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      if (!trovati.length) return;
      e.preventDefault();
      const giu = e.key === 'ArrowDown', n = trovati.length;
      attiva = attiva < 0 ? (giu ? 0 : n - 1) : (attiva + (giu ? 1 : -1) + n) % n;
      mostra();
    } else if (e.key === 'Enter') { e.preventDefault(); scegli(Math.max(0, attiva)); }
    else if (e.key === 'Escape' && !lista.hidden) { e.stopPropagation(); chiudiLista(); }
  });
  campo.closest('.ricerca').addEventListener('focusout', e => { if (!e.currentTarget.contains(e.relatedTarget)) chiudiLista(); });

  // ---------- testi e comandi fissi
  function testi() {
    T = LINGUE[st.lingua]; f = formati(st.lingua); N = numeriOra(); Tc = classi(T, N); Tl = classiLuoghi(T, LUOGHI_CLASSI);
    const sotto = d.passo > 1 ? riempi(T.sottoGrossa, N) : T.sotto;
    document.documentElement.lang = st.lingua; document.title = `${T.titolo}: ${sotto}`;
    document.querySelector('meta[name=description]').content = T.descr;
    $('titolo').firstChild.textContent = T.titolo; $('sotto').textContent = sotto;
    svuota($('firma')).append(T.di + ' ', el('a', { href: `https://agapitosantangelo.github.io/${st.lingua}/`, text: 'Agapito E. Santangelo' }));
    campo.placeholder = T.cerca; campo.setAttribute('aria-label', T.cerca);
    $('apriMetodo').textContent = T.metodo; $('aiuto').textContent = tattile ? T.aiutoTocco : T.aiuto; $('tasti').textContent = T.tasti;
    tela.setAttribute('aria-label', `${T.mappa}: ${T.cap[st.strato][0]}. ${T.leg[st.strato]}.`);
    $('lingue').setAttribute('aria-label', T.lingua);
    for (const [id, k] of [['piu', 'zoomPiu'], ['meno', 'zoomMeno'], ['intera', 'reset'], ['sx', 'ruotaS'], ['dx', 'ruotaD'], ['su', 'inclinaSu'], ['giu', 'inclinaGiu']]) { $(id).title = T[k]; $(id).setAttribute('aria-label', T[k]); }
    document.querySelectorAll('#lingue button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.l === st.lingua)));
    etichette.forEach(e => { e.nodo.textContent = NOMI_CITTA[st.lingua]?.[e.nome] || e.nome; });
    $('confiniT').textContent = T.confini;
    document.querySelectorAll('#confini button').forEach(b => { b.textContent = T.conf2[b.dataset.c]; b.title = b.dataset.c === 'com' ? T.comuniNota : ''; b.setAttribute('aria-pressed', String(st.confini[b.dataset.c])); });
    pannello(T, f, N, Tc);
  }
  document.querySelectorAll('#lingue button').forEach(b => b.addEventListener('click', () => {
    st.lingua = b.dataset.l;
    indirizzo({ lang: st.lingua });
    testi();
  }));
  document.querySelectorAll('#confini button').forEach(b => b.addEventListener('click', () => {
    st.confini[b.dataset.c] = !st.confini[b.dataset.c];
    b.setAttribute('aria-pressed', String(st.confini[b.dataset.c])); richiedi();
  }));
  $('apriMetodo').addEventListener('click', () => { disegnaMetodo($('metodo'), st.lingua, T, f, m, N, Tc, d.passo > 1); $('metodo').showModal(); });
  const tasto = (id, gesto) => $(id).addEventListener('click', () => { gesto(); st.manuale = true; richiedi(); });
  tasto('piu', () => cam.zoom(ZOOM_TASTO)); tasto('meno', () => cam.zoom(1 / ZOOM_TASTO));
  tasto('sx', () => cam.ruota(-GIRO_TASTO, 0)); tasto('dx', () => cam.ruota(GIRO_TASTO, 0));
  tasto('su', () => cam.ruota(0, INCLINA_TASTO)); tasto('giu', () => cam.ruota(0, -INCLINA_TASTO));
  $('intera').addEventListener('click', () => { st.manuale = false; cam.vai(vista(st.strato), quieto()); richiedi(); });
  // Le frecce cambiano capitolo solo quando il fuoco non è su un campo, sulla mappa o nella finestra del metodo.
  addEventListener('keydown', e => {
    if ($('metodo').open) return;
    if (e.key === 'Escape' && st.scheda && !e.target.closest?.('input, textarea, select')) { az.chiudiScheda(); return; }   // anche con il fuoco sulla mappa
    if (e.target.closest?.('input, textarea, select, #scena')) return;
    const i = ORDINE.indexOf(st.strato);
    if (e.key === 'ArrowRight') vai(ORDINE[i + 1]);
    if (e.key === 'ArrowLeft') vai(ORDINE[i - 1]);
  });
  new ResizeObserver(misura).observe(tela);
  new ResizeObserver(misura).observe($('pannello'));

  testi(); misura();
  $('avviso').hidden = true;
  // un collegamento ricevuto riapre lo strato e il comune che aveva chi l'ha mandato
  const chiesto = new URLSearchParams(location.search);
  if (ORDINE.includes(chiesto.get('s'))) vai(chiesto.get('s'));
  const daAprire = indiceNomi.find(c => c.etichetta === chiesto.get('c'));
  if (daAprire) { campo.value = daAprire.etichetta; scegliComune(daAprire.id); }
  if (new URLSearchParams(location.search).has('debug')) window.__strati = { st, d, pieni, vai, cam, colpisci, richiedi, scegliComune, scegliCella, altezza, centro, tempi };
}

// Mentre i dati arrivano si dice che cosa sta succedendo; se qualcosa va storto, il messaggio dice che cosa.
const avviso = document.getElementById('avviso');
avviso.textContent = LINGUE[scegliLingua()].carico;
avvia().catch(err => {
  console.error(err);
  const T = LINGUE[scegliLingua()], noto = { rete: T.errRete, dati: T.errDati }[err.tipo];
  avviso.hidden = false; avviso.classList.add('errore');
  avviso.textContent = noto || (err.message === 'WebGL2' || err.tipo === 'browser' ? T.errore : `${T.errore} (${err.message})`);
});
