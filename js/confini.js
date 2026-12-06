// Confini lungo i lati delle celle: ogni cella appartiene al comune che ne copre la parte maggiore.
// Maschera per cella: bit 0-3 = confine comunale a nord, est, sud, ovest; bit 4-7 = confine regionale.
// Distanza per cella: 1 = tocca un confine regionale, 2 = la cella accanto, ... fino a DISTANZA_MAX; 0 = più lontano.
// Serve da lontano, quando una cella è più piccola di un pixel e la linea deve allargarsi alle celle vicine.
const LATI = [[-1, 0], [0, 1], [1, 0], [0, -1]];   // [riga, colonna] verso nord, est, sud, ovest
const BIT_REGIONE = 4;
const MASCHERA_REGIONE = 0b11110000;
export const DISTANZA_MAX = 6;

export function mascheraConfini(d) {
  const m = new Uint8Array(d.n);
  for (let i = 0; i < d.n; i++) {
    const r = d.row[i], c = d.col[i], com = d.com[i], reg = d.reg[com - 1];
    LATI.forEach(([dr, dc], lato) => {
      const rr = r + dr, cc = c + dc;
      if (rr < 0 || cc < 0 || rr >= d.h || cc >= d.w) return;
      const j = d.indice[rr * d.w + cc];
      if (j < 0 || d.com[j] === com) return;            // mare, estero o stesso comune: nessuna linea
      m[i] |= 1 << lato;
      if (d.reg[d.com[j] - 1] !== reg) m[i] |= 1 << (lato + BIT_REGIONE);
    });
  }
  return { maschera: m, distanza: distanzaRegionale(d, m) };
}

function distanzaRegionale(d, m) {
  const dist = new Uint8Array(d.n);
  let fronte = [];
  for (let i = 0; i < d.n; i++) if (m[i] & MASCHERA_REGIONE) { dist[i] = 1; fronte.push(i); }
  for (let passo = 2; passo <= DISTANZA_MAX && fronte.length; passo++) {
    const prossimo = [];
    for (const i of fronte) {
      for (const [dr, dc] of LATI) {
        const rr = d.row[i] + dr, cc = d.col[i] + dc;
        if (rr < 0 || cc < 0 || rr >= d.h || cc >= d.w) continue;
        const j = d.indice[rr * d.w + cc];
        if (j < 0 || dist[j]) continue;
        dist[j] = passo; prossimo.push(j);
      }
    }
    fronte = prossimo;
  }
  return dist;
}
