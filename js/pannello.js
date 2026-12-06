// La finestra in basso. Sotto, la sintesi: i sette strati in fila, ognuno con il suo numero, che fa anche da navigazione.
// Sopra, il dettaglio dello strato scelto (testo, comandi, legenda), che si può richiudere per lasciare spazio alla mappa.
// La scheda della cella o del comune scelti è una finestra a parte. La fila degli strati è stabile; a ogni ridisegno si
// ricostruisce solo il dettaglio, e il fuoco da tastiera e lo scorrimento restano dove erano.
import { el, svuota } from './dom.js';
import { STRATI, ORDINE, COPERTURE, MOTIVI, CLASSI_PM, RAMPE, ZERO, ESP, SENZA_STIMA, SENZA_LUCE, meta50 } from './strati.js';
import { riempi, classiLuoghi } from './i18n.js';

const TACCHE = { pop: [10, 100, 1000, 10000], luoghi: [1, 10, 100, 1000], vol: [.01, .1, 1, 10], luce: [.1, 1, 10, 100] };
export const LUOGHI_CLASSI = [1, 5, 20];   // la scheda di una cella dà solo la classe: il conteggio cambia da una release all'altra
const QUOTA_MINIMA = .0005;      // sotto lo 0,05% la voce non si mostra
const CIFRE = 3;                 // i km² del cursore si mostrano con tre cifre significative
const tonda = x => { const e = 10 ** Math.max(0, Math.floor(Math.log10(Math.max(x, 1))) - (CIFRE - 1)); return Math.round(x / e) * e; };

export function creaPannello(radice, finestraScheda, d, st, az) {
  const m = d.meta, tela = document.getElementById('scena');
  const piega = el('button', { class: 'piega', 'data-k': 'piega', 'aria-controls': 'dettaglio', onclick: () => az.piega() });
  const dettaglio = el('div', { class: 'dettaglio', id: 'dettaglio' }), nav = el('nav', { class: 'tappe' });
  const tappe = ORDINE.map((k, i) => el('button', { 'data-k': 't-' + k, onclick: () => az.vai(k) },
    el('span', { class: 'n', text: i + 1 }), el('span', { class: 'nome' }), el('strong'), el('small')));
  nav.append(...tappe); radice.append(piega, dettaglio, nav);
  let ultimo = '';

  // il numero che riassume uno strato: lo stesso nella fila in basso e negli annunci
  const numero = (k, T, f, n) => STRATI[k].cursore ? meta50(k, f, m) : riempi(T.cap[k][1], n);

  // la frase del cursore descrive le colonne rimaste in piedi, contate con la stessa regola dello shader
  const frase = (T, f) => {
    const campo = STRATI[st.strato].cursore;
    if (!campo || st.parte >= 100) return '';
    const a = d.curve[campo].accese(st.parte);
    return riempi(T.frase[campo], { p: f.pct(a.massa), q: f.pct(a.quota), k: f.n(tonda(a.km2)) });
  };

  function cursore(T, f) {
    if (!STRATI[st.strato].cursore) return null;
    const testo = el('p', { class: 'frase' }), valore = el('span', { class: 'valore', 'aria-hidden': 'true' });
    const scrivi = () => {
      const t = frase(T, f);
      testo.textContent = t || ' ';
      valore.textContent = st.parte >= 100 ? T.tutto : st.parte + '%';
      input.setAttribute('aria-valuetext', t || T.tutto);
      return t;
    };
    const input = el('input', { type: 'range', min: 10, max: 100, step: 5, value: st.parte, id: 'parte', 'data-k': 'parte',
      oninput: e => { st.parte = +e.target.value; az.taglio(scrivi()); } });
    scrivi();
    return el('div', { class: 'blocco' }, el('label', { for: 'parte', text: T.cursore }), el('div', { class: 'riga' }, input, valore), testo);
  }

  // le classi del territorio senza residenti: una voce per classe con la sua quota, da toccare per isolarla
  function classi(T, f, Tc) {
    if (st.strato !== 'vuoto') return null;
    const quote = st.lettura === 'forma' ? m.motivi_forma : m.motivi_copertura;
    const righe = MOTIVI.map((x, k) => x && { k, nome: x[0], col: x[1], q: quote[x[0]] }).filter(r => r && r.q >= QUOTA_MINIMA).sort((a, b) => b.q - a.q);
    const scelta = (id, testo) => el('button', { class: st.lettura === id ? 'on' : '', 'aria-pressed': String(st.lettura === id), 'data-k': 'l-' + id, text: testo, onclick: () => az.lettura(id) });
    return el('div', { class: 'blocco' },
      el('div', { class: 'intesta' }, el('h3', { id: 'tClassi', text: T.leg.vuoto }),
        el('div', { class: 'seg', role: 'group', 'aria-label': T.ordine }, scelta('forma', T.lettForma), scelta('cop', T.lettCop))),
      el('div', { class: 'voci', role: 'group', 'aria-labelledby': 'tClassi' }, righe.map(r => el('button', { class: st.solo === r.k ? 'on' : '', 'aria-pressed': String(st.solo === r.k), 'data-k': 'm-' + r.k, onclick: () => az.solo(r.k) },
        el('em', { style: `background:${r.col}` }), el('span', { text: Tc[r.nome] }), el('b', { text: f.pct(r.q) })))),
      el('p', { class: 'nota', text: T.tocca }));
  }

  function legenda(T, f) {
    const s = st.strato, titolo = el('h3', { id: 'tLegenda', text: T.leg[s] });
    const campioni = voci => el('div', { class: 'campioni' }, voci.map(([c, t]) => el('span', {}, el('em', { style: `background:${c}` }), t)));
    if (s === 'vuoto') return null;
    if (s === 'forma') return el('div', { class: 'blocco legenda' }, titolo,
      el('div', { class: 'voci', role: 'group', 'aria-labelledby': 'tLegenda' }, COPERTURE.map((x, k) => x && el('button', { class: st.soloCop === k ? 'on' : '', 'aria-pressed': String(st.soloCop === k), 'data-k': 'c-' + k, onclick: () => az.soloCop(k) },
        el('em', { style: `background:${x[1]}` }), el('span', { text: T.coperture[x[0]] })))),
      el('p', { class: 'nota', text: T.tocca }));
    if (s === 'aria') return el('div', { class: 'blocco legenda' }, titolo, campioni([...CLASSI_PM.map(([lim, c], i) =>
      [c, i === 0 ? `${T.fino} ${lim}` : lim === Infinity ? `${T.oltre} ${CLASSI_PM[i - 1][0]}` : `${CLASSI_PM[i - 1][0]}–${lim}`]),
      ...(m.pm_senza_stima.celle ? [[SENZA_STIMA, T.senzaStima]] : [])]));
    const mx = s === 'vol' ? m.max.vol / 1e6 : m.max[s];
    return el('div', { class: 'blocco legenda' }, titolo,
      el('div', { class: 'scala-riga' }, campioni([[ZERO[s], '0'], ...(s === 'luce' && m.luce_senza_dato.celle ? [[SENZA_LUCE, T.senzaDato]] : [])]),
        el('div', { class: 'scala-corpo' },
          el('div', { class: 'scala', style: `background:linear-gradient(to right,${RAMPE[s].join(',')})` }),
          el('div', { class: 'tacche' }, TACCHE[s].filter(v => v <= mx).map(v => el('span', { style: `left:${Math.pow(v / mx, ESP[s]) * 100}%`, text: f.n(v, v < .1 ? 2 : v < 1 ? 1 : 0) }))))));
  }

  // la scheda della cella o del comune scelti: una finestra a parte, che non dipende dal dettaglio aperto o chiuso
  function scheda(T, f, n, Tc) {
    const c = st.scheda, dentro = finestraScheda.contains(document.activeElement);
    document.body.classList.toggle('con-scheda', !!c);
    svuota(finestraScheda);
    finestraScheda.hidden = !c;
    if (!c) { if (dentro) tela.focus({ preventScroll: true }); return; }
    const riga = (k, v) => v == null ? null : [el('dt', { text: k }), el('dd', { text: v })];
    const italia = v => ` (${riempi(T.italia, { v })})`;
    const corpo = c.tipo === 'comune'
      ? [riga(riempi(T.resUff, n), f.n(c.pop)), riga(T.superficie, `${f.n(c.km2, 1)} km²`),
        riga(T.densita, `${f.n(c.pop / c.km2)} ${T.abkm}` + italia(f.n(m.pop / m.terra_km2))),
        riga(T.vuotoCom, f.pct(c.vuoto, 0) + italia(f.pct(m.vuoto_quota, 0)))]
      : [riga(T.res, f.n(c.pop)), riga(T.anz, c.anz == null ? null : c.anz + '%'), riga(T.quota, `${f.n(c.quota)} m · ${T.pend} ${c.pend}%`),
        riga(T.luoghi, classiLuoghi(T, LUOGHI_CLASSI)[c.luoghi]), riga(T.edif, `${f.n(c.vol, 2)} ${T.mln}`), riga(T.luce, c.luce == null ? T.nd : `${f.n(c.luce, 1)} ${T.unitaLuce}`), riga(T.pm, c.pm ? f.n(c.pm, 1) + ' µg/m³' : T.nd),
        riga(T.leg.forma, T.coperture[c.cop]), riga(T.motivo, c.classe ? Tc[c.classe] : null)];
    finestraScheda.setAttribute('aria-label', c.nome);
    finestraScheda.append(
      el('button', { class: 'x', 'aria-label': T.chiudi, 'data-k': 'x', text: '×', onclick: az.chiudiScheda }),
      el('h3', { text: c.nome }), el('p', { class: 'nota', text: [c.regione, c.tipo === 'comune' ? T.comune : (d.passo > 1 ? riempi(T.cellaM, n) : T.cella)].filter(Boolean).join(' · ') }), el('dl', {}, corpo),
      c.tipo === 'comune' ? el('button', { class: 'azione', 'data-k': 'copia', text: T.copia, onclick: e => az.copia(e.currentTarget) })
        : c.com >= 0 ? el('button', { class: 'azione', 'data-k': 'vaicom', text: T.vaiComune, onclick: () => az.comune(c.com) }) : null);
    if (dentro) finestraScheda.querySelector('[data-k="x"]').focus({ preventScroll: true });
  }

  function disegna(T, f, n, Tc) {
    const s = st.strato, i = ORDINE.indexOf(s), [titolo, , , testo] = T.cap[s];
    // la sintesi: nome, numero e didascalia di ogni strato
    nav.setAttribute('aria-label', T.capitoli);
    tappe.forEach((b, j) => {
      const k = ORDINE[j], on = k === s, [, nome, valore, didascalia] = b.children;
      b.className = on ? 'on' : '';
      nome.textContent = T.cap[k][0]; valore.textContent = numero(k, T, f, n); didascalia.textContent = riempi(T.cap[k][2], n);
      b.title = `${T.cap[k][0]}: ${valore.textContent} ${didascalia.textContent}`;   // la didascalia può essere tagliata: qui resta intera
      if (on) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
    });
    piega.textContent = st.aperto ? `${T.chiudiDett} ▾` : `${T.apriDett} ▴`;
    piega.setAttribute('aria-expanded', String(st.aperto));

    // il dettaglio dello strato scelto, in colonne: testo, comandi, legenda
    const chiave = `${s}|${st.lingua}`, fuoco = dettaglio.contains(document.activeElement) ? document.activeElement.dataset.k : null, scorri = dettaglio.scrollTop;
    const colonne = [
      el('div', { class: 'blocco' }, el('h2', { text: titolo }), el('p', { class: 'testo', text: riempi(testo, n) }),
        // sulla griglia grossa dei telefoni i numeri del testo restano quelli delle celle da 1 km²: lo si dice in ogni capitolo
        d.passo > 1 ? el('p', { class: 'nota', text: riempi(T.griglia2 + (s === 'vuoto' ? ' ' + T.vuotoGriglia : ''), n) }) : null),
      cursore(T, f), classi(T, f, Tc), legenda(T, f)].filter(Boolean);
    svuota(dettaglio).append(...colonne);
    dettaglio.className = 'dettaglio' + (colonne.length < 3 ? ' due' : '');
    dettaglio.hidden = !st.aperto;
    dettaglio.scrollTop = chiave === ultimo ? scorri : 0;
    if (fuoco) (dettaglio.querySelector(`[data-k="${fuoco}"]`) || piega).focus({ preventScroll: true });
    // su uno schermo stretto la fila scorre: lo strato scelto resta in vista
    if (chiave !== ultimo && nav.scrollWidth > nav.clientWidth) nav.scrollTo({ left: tappe[i].offsetLeft - (nav.clientWidth - tappe[i].offsetWidth) / 2 });
    ultimo = chiave;
    scheda(T, f, n, Tc);
  }
  disegna.frase = frase;
  disegna.numero = numero;
  return disegna;
}
