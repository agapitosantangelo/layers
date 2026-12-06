// Carica i dati e li prepara: celle, indice spaziale, curve di concentrazione.
const TIPI = { u1: Uint8Array, u2: Uint16Array, u4: Uint32Array };
const ALFA_PIENA = 255;

// Gli errori portano un tipo, così il messaggio dice che cosa è andato storto davvero.
function errore(tipo, dettaglio) {
  return Object.assign(new Error(dettaglio), { tipo });
}

async function scarica(url, opzioni) {
  let r;
  try { r = await fetch(url, opzioni); } catch (e) { throw errore('rete', `${url}: ${e.message}`); }
  if (!r.ok) throw errore('rete', `${url}: ${r.status}`);
  return r;
}

async function leggiJson(url, opzioni) {
  const r = await scarica(url, opzioni);
  try { return await r.json(); } catch (e) { throw errore('dati', `${url}: ${e.message}`); }
}

async function leggiGz(url) {
  if (!('DecompressionStream' in window)) throw errore('browser', 'DecompressionStream');
  const r = await scarica(url);
  try { return await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); } catch (e) { throw errore('dati', `${url}: ${e.message}`); }
}

export async function carica() {
  // meta.json si rilegge sempre; gli altri due file portano la sua versione nell'indirizzo, così non si mescolano mai.
  const meta = await leggiJson('data/meta.json', { cache: 'no-cache' });
  const v = `?v=${meta.versione}`;
  const [comuni, buf] = await Promise.all([leggiJson('data/comuni.json' + v), leggiGz('data/italia.bin.gz' + v)]);
  if (buf.byteLength !== meta.byte || comuni.versione !== meta.versione) throw errore('dati', `versione ${meta.versione}, ${buf.byteLength} byte`);
  const d = { n: meta.n, w: meta.w, h: meta.h, passo: 1, meta, comuni, nomi: comuni.nomi, reg: comuni.reg, regioni: comuni.regioni };
  let off = 0;
  for (const [nome, tipo] of meta.campi) {
    const T = TIPI[tipo], byte = T.BYTES_PER_ELEMENT * d.n;
    d[nome] = new T(buf.slice(off, off + byte));
    off += byte;
  }
  d.col = new Uint16Array(d.n);
  d.row = new Uint16Array(d.n);
  let lin = 0;
  for (let i = 0; i < d.n; i++) {
    lin += d.salto[i];
    d.row[i] = (lin / d.w) | 0;
    d.col[i] = lin % d.w;
  }
  d.area = Float32Array.from(d.frac, f => f / 255);
  // dove il prodotto della luce non ha dato (laguna di Venezia) la cella resta senza valore, non a zero
  d.senzaLuce = Uint8Array.from(d.luce, v => +(v === meta.unita.luce_senza_dato));
  for (let i = 0; i < d.n; i++) if (d.senzaLuce[i]) d.luce[i] = 0;
  d.popTot = d.pop; d.volTot = d.vol; d.luoghiTot = d.luoghi;   // a 1 km il totale della cella coincide con la densità
  return indicizza(d);
}

// Le curve si calcolano una volta sola, sulla griglia che si disegna davvero.
// Fra celle con lo stesso numero di luoghi (migliaia ne hanno uno solo) vengono prima quelle con più residenti.
export const curve = d => ({
  pop: curva(d.pop, d.popTot, d.area, d.meta.terra_km2),
  luoghi: curva(d.luoghi, d.luoghiTot, d.area, d.meta.terra_km2, d.popTot),
  vol: curva(d.vol, d.volTot, d.area, d.meta.terra_km2),
  luce: curva(d.luce, Float64Array.from(d.luce, (v, i) => v * d.area[i]), d.area, d.meta.terra_km2),
});

// Curva di concentrazione. Le celle si ordinano per il valore della cella (chiave, la stessa grandezza che dà l'altezza
// della colonna: è la convenzione della pipeline); a parità decide lo spareggio; la massa è ciò che si somma.
// alfa[i] = parte del totale già raccolta dalle celle più dense, su 8 bit: è lo stesso valore che lo shader
// confronta con il cursore, quindi accese(parte) descrive esattamente le colonne rimaste in piedi.
function curva(chiave, massa, area, terraTot, spareggio) {
  const n = chiave.length, pari = spareggio ? (a, b) => spareggio[a] === spareggio[b] : () => true;
  const ordine = Uint32Array.from({ length: n }, (_, i) => i).sort(spareggio ? (a, b) => chiave[b] - chiave[a] || spareggio[b] - spareggio[a] : (a, b) => chiave[b] - chiave[a]);
  let tot = 0;
  for (let i = 0; i < n; i++) tot += massa[i];
  const alfa = new Uint8Array(n).fill(ALFA_PIENA), massaPer = new Float64Array(ALFA_PIENA + 2), kmPer = new Float64Array(ALFA_PIENA + 2);
  let raccolta = 0;
  for (let k = 0; k < n;) {
    let fine = k, somma = 0;
    while (fine < n && chiave[ordine[fine]] === chiave[ordine[k]] && pari(ordine[fine], ordine[k])) somma += massa[ordine[fine++]];
    const a = chiave[ordine[k]] > 0 ? Math.min(ALFA_PIENA, Math.round(raccolta / tot * ALFA_PIENA)) : ALFA_PIENA;
    for (let j = k; j < fine; j++) { const i = ordine[j]; alfa[i] = a; massaPer[a + 1] += massa[i]; kmPer[a + 1] += area[i]; }
    raccolta += somma; k = fine;
  }
  for (let a = 1; a <= ALFA_PIENA + 1; a++) { massaPer[a] += massaPer[a - 1]; kmPer[a] += kmPer[a - 1]; }
  return {
    alfa,
    // parte in percento (10…95): accesa è la cella con alfa * 100 < parte * 255, come nello shader
    accese(parte) {
      const soglia = Math.min(ALFA_PIENA + 1, Math.ceil(parte * ALFA_PIENA / 100));
      return { massa: massaPer[soglia] / tot, quota: kmPer[soglia] / terraTot, km2: kmPer[soglia] };
    },
  };
}

function indicizza(d) {
  d.indice = new Int32Array(d.w * d.h).fill(-1);
  for (let i = 0; i < d.n; i++) d.indice[d.row[i] * d.w + d.col[i]] = i;
  return d;
}

const moda = voti => +Object.entries(voti).sort((a, b) => b[1] - a[1])[0][0];

// Celle più grandi per i telefoni: densità medie, totali a parte, categorie per moda, classe solo se tutto è vuoto.
export function riduci(d, passo) {
  const w = Math.ceil(d.w / passo), h = Math.ceil(d.h / passo), gruppi = new Map();
  for (let i = 0; i < d.n; i++) {
    const k = ((d.row[i] / passo) | 0) * w + ((d.col[i] / passo) | 0);
    if (gruppi.has(k)) gruppi.get(k).push(i); else gruppi.set(k, [i]);
  }
  const chiavi = [...gruppi.keys()].sort((a, b) => a - b), n = chiavi.length;
  const u2 = () => new Uint16Array(n), u1 = () => new Uint8Array(n), f4 = () => new Float32Array(n);
  const o = { ...d, n, w, h, passo, col: u2(), row: u2(), pop: f4(), luoghi: f4(), vol: f4(), luce: f4(), quota: u2(), com: u2(), senzaLuce: u1(),
    old: u1(), pend: u1(), pm: u1(), dom: u1(), forma: u1(), cop: u1(), area: f4(), popTot: new Uint32Array(n), volTot: new Uint32Array(n), luoghiTot: new Uint32Array(n) };
  chiavi.forEach((k, j) => fondi(d, o, gruppi.get(k), j, k, w, passo));
  return indicizza(o);
}

function fondi(d, o, L, j, k, w, passo) {
  const s = { area: 0, pop: 0, luoghi: 0, vol: 0, luce: 0, areaLuce: 0, quota: 0, pend: 0, pm: 0, npm: 0, anz: 0 };
  const voti = { dom: {}, forma: {}, cop: {} };
  let alto = L[0];
  for (const i of L) {
    s.area += d.area[i]; s.pop += d.pop[i]; s.luoghi += d.luoghi[i]; s.vol += d.vol[i]; s.quota += d.quota[i]; s.pend += d.pend[i];
    if (!d.senzaLuce[i]) { s.luce += d.luce[i] * d.area[i]; s.areaLuce += d.area[i]; }
    if (d.pm[i]) { s.pm += d.pm[i]; s.npm++; }
    if (d.old[i] < 255) s.anz += d.old[i] * d.pop[i];
    if (d.pop[i] > d.pop[alto]) alto = i;
    voti.dom[d.dom[i]] = (voti.dom[d.dom[i]] || 0) + 1;
    for (const c of ['forma', 'cop']) if (d.pop[i] === 0) voti[c][d[c][i]] = (voti[c][d[c][i]] || 0) + 1;
  }
  const m = passo * passo, N = L.length;
  o.col[j] = k % w; o.row[j] = (k / w) | 0; o.area[j] = s.area; o.popTot[j] = s.pop; o.volTot[j] = s.vol; o.luoghiTot[j] = s.luoghi;
  o.pop[j] = s.pop / m; o.luoghi[j] = s.luoghi / m; o.vol[j] = s.vol / m; o.luce[j] = s.areaLuce ? s.luce / s.areaLuce : 0; o.senzaLuce[j] = +!s.areaLuce; o.quota[j] = Math.round(s.quota / N); o.pend[j] = Math.round(s.pend / N);
  o.pm[j] = s.npm ? Math.round(s.pm / s.npm) : 0;
  o.old[j] = s.pop ? Math.round(s.anz / s.pop) : 255;
  o.com[j] = d.com[alto];
  o.dom[j] = moda(voti.dom);
  o.forma[j] = s.pop ? 0 : moda(voti.forma);
  o.cop[j] = s.pop ? 0 : moda(voti.cop);
}
