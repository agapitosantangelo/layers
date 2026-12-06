// I sette strati: altezze, colori, legende. I colori non dipendono mai da numeri scritti a mano nei testi.
const rgb = h => [1, 3, 5].map(k => parseInt(h.slice(k, k + 2), 16));
const rampa = colori => {
  const c = colori.map(rgb);
  return t => {
    const u = Math.min(.9999, Math.max(0, t)) * (c.length - 1), i = u | 0, f = u - i;
    return [0, 1, 2].map(k => c[i][k] + (c[i + 1][k] - c[i][k]) * f);
  };
};

// Le due palette a categorie sono state scostate finché ogni coppia resta distinguibile anche senza il rosso o il verde
// (simulazione Machado 2009, distanza CIEDE2000 di almeno 13 fra tutte le coppie in protanopia e deuteranopia).
export const COPERTURE = [null, ['bosco', '#528d75'], ['coltivi', '#ebd284'], ['prati', '#9cae82'], ['costruito', '#b6564d'], ['roccia', '#cdc8c0'], ['acqua', '#7ba7c9']];
export const MOTIVI = [null, ['acqua', '#457baa'], ['costruito', '#cf2152'], ['quota', '#9381f8'], ['pendenza', '#c78144'], ['bosco', '#056c45'], ['coltivi', '#e0ae05'], ['prati', '#41b18b'], ['roccia', '#8b8f9a']];
// Oltre i 20 µg/m³ non si distingue più: il massimo di cella è poco sopra 25 e quella quota cambia molto da un anno all'altro.
export const CLASSI_PM = [[10, '#4b97a0'], [15, '#e3ad70'], [20, '#c8743f'], [Infinity, '#8a2f22']];
export const RAMPE = {
  pop: ['#c9d7ea', '#8fb0d8', '#4f80bd', '#27548f', '#0f2a57'],
  luoghi: ['#e3d3e8', '#c59bd0', '#9d62b4', '#6c3489', '#391352'],
  vol: ['#ead3bd', '#dca883', '#c4734b', '#97401f', '#5e1c0b'],
  luce: ['#3a3020', '#7d5519', '#c98a22', '#f5c25a', '#fff6da'],
};
export const ZERO = { pop: '#dde2ea', luoghi: '#e6e1e8', vol: '#e6dccf', luce: '#1a2132' };
export const SENZA_STIMA = '#cfcac2', SENZA_LUCE = '#4a5163';
export const ESP = { pop: .3, luoghi: .34, vol: .3, luce: .42 };
const NEUTRO = '#e4e0d6', NEUTRO_CHIARO = '#f3f0e8';   // il secondo fa da fondo quando si isola una copertura (roccia e neve sono chiare)

export const STRATI = {
  forma: { alto: 62, pieno: 1, dim: '#e8e4da', acc: '#7a00ff', cam: { x: 10, z: 20, d: 2250, az: .34, el: .74 } },
  pop: { alto: 190, pieno: .94, dim: '#dde2ea', acc: '#ff6a00', cursore: 'pop', cam: { x: 10, z: 20, d: 2350, az: .16, el: .86 } },
  luoghi: { alto: 190, pieno: .94, dim: '#e6e1e8', acc: '#ff6a00', cursore: 'luoghi', circa: 1, cam: { x: 10, z: 20, d: 2350, az: .3, el: .84 } },
  vol: { alto: 190, pieno: .94, dim: '#e6dccf', acc: '#0057ff', cursore: 'vol', cam: { x: 10, z: 20, d: 2350, az: -.2, el: .8 } },
  luce: { alto: 150, pieno: .94, dim: '#1a2132', acc: '#7fd6ff', cursore: 'luce', circa: 0, cam: { x: 10, z: 20, d: 2350, az: .1, el: .95 } },
  aria: { alto: 120, pieno: .97, dim: '#e4e0d6', acc: '#7a00ff', cam: { x: 10, z: 0, d: 2300, az: .12, el: .98 } },
  vuoto: { alto: 62, pieno: 1, dim: '#e8e4da', acc: '#101216', cam: { x: 10, z: 20, d: 2250, az: 0, el: 1.08 } },
};
export const ORDINE = Object.keys(STRATI);
export const rgb01 = h => rgb(h).map(v => v / 255);
// Valore massimo di uno strato continuo, nelle unità del file.
export const massimo = (m, campo) => campo === 'vol' ? m.max.vol / m.unita.vol : campo === 'luce' ? m.max.luce * m.unita.luce : m.max[campo];
// La quota di territorio che contiene metà di uno strato. Dove dipende dal prodotto o dal filtro (luce, luoghi) porta il segno ≈
// e i decimali che reggono: nessuno per la luce, uno per i luoghi. Ogni strato ha anche il suo colore di selezione (acc),
// scelto lontano dalla propria palette.
export const meta50 = (k, f, m) => STRATI[k].circa == null ? f.pct(m.conc[k]['50']) : '≈ ' + f.pct(m.conc[k]['50'], STRATI[k].circa);

// Ombreggiatura del rilievo, luce da nord-ovest.
function ombre(d) {
  const o = new Float32Array(d.n), off = d.meta.unita.quota;
  const q = (r, c, v) => { if (r < 0 || c < 0 || r >= d.h || c >= d.w) return v; const j = d.indice[r * d.w + c]; return j < 0 ? v : d.quota[j] - off; };
  for (let i = 0; i < d.n; i++) {
    const r = d.row[i], c = d.col[i], v = d.quota[i] - off;
    const gx = (q(r, c + 1, v) - q(r, c - 1, v)) / (2000 * d.passo) * 4, gz = (q(r + 1, c, v) - q(r - 1, c, v)) / (2000 * d.passo) * 4;
    const l = (gx * .5 + gz * .5 + .9) / Math.sqrt(gx * gx + gz * gz + 1) / .9;
    o[i] = Math.min(1.16, Math.max(.62, .25 + .75 * l));
  }
  return o;
}

export function altezze(d, nome) {
  const h = new Float32Array(d.n), A = STRATI[nome].alto, m = d.meta, u = m.unita;
  if (nome === 'forma' || nome === 'vuoto') for (let i = 0; i < d.n; i++) h[i] = Math.max(0, d.quota[i] - u.quota) / m.max.quota * A;
  else {
    const campo = nome === 'aria' ? 'pop' : nome, mx = massimo(m, campo);
    for (let i = 0; i < d.n; i++) h[i] = d[campo][i] / mx * A;
  }
  return h;
}

export function creaColori(d) {
  const luci = ombre(d), m = d.meta, u = m.unita;
  const scrivi = (o, i, c, l = 1, a = 0) => { o[i * 4] = Math.min(255, c[0] * l); o[i * 4 + 1] = Math.min(255, c[1] * l); o[i * 4 + 2] = Math.min(255, c[2] * l); o[i * 4 + 3] = a; };
  const continuo = campo => () => {
    const o = new Uint8Array(d.n * 4), f = rampa(RAMPE[campo]), z = rgb(ZERO[campo]), alfa = d.curve[campo].alfa;
    const mx = massimo(m, campo), buio = campo === 'luce' ? rgb(SENZA_LUCE) : null;
    for (let i = 0; i < d.n; i++) scrivi(o, i, buio && d.senzaLuce[i] ? buio : d[campo][i] ? f(Math.pow(d[campo][i] / mx, ESP[campo])) : z, 1, alfa[i]);
    return o;
  };
  return {
    forma({ solo = 0 } = {}) {
      const o = new Uint8Array(d.n * 4), c = COPERTURE.map(x => x && rgb(x[1])), n = rgb(NEUTRO_CHIARO);
      for (let i = 0; i < d.n; i++) scrivi(o, i, !solo || solo === d.dom[i] ? c[d.dom[i]] : n, luci[i]);
      return o;
    },
    pop: continuo('pop'), luoghi: continuo('luoghi'), vol: continuo('vol'), luce: continuo('luce'),
    aria() {
      const o = new Uint8Array(d.n * 4), c = CLASSI_PM.map(x => rgb(x[1])), nd = rgb(SENZA_STIMA);
      for (let i = 0; i < d.n; i++) scrivi(o, i, d.pm[i] ? c[CLASSI_PM.findIndex(x => d.pm[i] / u.pm <= x[0])] : nd);
      return o;
    },
    vuoto({ lettura = 'forma', solo = 0 } = {}) {
      const o = new Uint8Array(d.n * 4), c = MOTIVI.map(x => x && rgb(x[1])), n = rgb(NEUTRO);
      for (let i = 0; i < d.n; i++) { const k = d[lettura][i]; scrivi(o, i, k && (!solo || solo === k) ? c[k] : n, luci[i]); }
      return o;
    },
  };
}
