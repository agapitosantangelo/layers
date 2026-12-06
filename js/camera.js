// Camera orbitale con inerzia e comandi da mouse, tastiera e tocco.
export const FOV = 28 * Math.PI / 180;
const VICINO = 4, LONTANO = 14000;
const LIM = { dMin: 45, dMax: 7000, elMin: .28, elMax: 1.5 };
const stringi = (v, a, b) => Math.min(b, Math.max(a, v));

function prodotto(a, b) {
  const o = new Float32Array(16);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k];
  return o;
}

export function creaCamera(limiti) {
  const meta = { x: 0, z: 0, d: 2300, az: .2, el: .9 }, ora = { ...meta };
  const cam = { meta, ora, shiftX: 0, shiftY: 0, w: 1, h: 1, vp: new Float32Array(16), occhio: [0, 0, 0], quieto: false };

  cam.vai = (p, subito = false) => { Object.assign(meta, p); contieni(); if (subito) Object.assign(ora, meta); };
  function contieni() {
    meta.x = stringi(meta.x, -limiti.x, limiti.x); meta.z = stringi(meta.z, -limiti.z, limiti.z);
    meta.d = stringi(meta.d, LIM.dMin, LIM.dMax); meta.el = stringi(meta.el, LIM.elMin, LIM.elMax);
  }
  cam.passo = dt => {
    const k = cam.quieto ? 1 : 1 - Math.exp(-dt * 5.5);        // con «movimento ridotto» la camera arriva subito
    let moto = 0;
    for (const c of ['x', 'z', 'd', 'az', 'el']) {
      const dif = meta[c] - ora[c], scala = c === 'd' ? ora.d : (c === 'x' || c === 'z') ? ora.d : 1;
      ora[c] += dif * k;
      moto = Math.max(moto, Math.abs(dif) / scala);
    }
    aggiorna();
    return moto > 2e-4;
  };
  function aggiorna() {
    const { x, z, d, az, el } = ora, ce = Math.cos(el), se = Math.sin(el), ca = Math.cos(az), sa = Math.sin(az);
    const e = [x + d * sa * ce, d * se, z + d * ca * ce];
    const R = [ca, 0, -sa], B = [sa * ce, se, ca * ce], UU = [-sa * se, ce, -ca * se];
    const dot = v => -(v[0] * e[0] + v[1] * e[1] + v[2] * e[2]);
    const V = [R[0], UU[0], B[0], 0, R[1], UU[1], B[1], 0, R[2], UU[2], B[2], 0, dot(R), dot(UU), dot(B), 1];
    const f = 1 / Math.tan(FOV / 2), asp = cam.w / cam.h, nf = 1 / (VICINO - LONTANO);
    const P = [f / asp, 0, 0, 0, 0, f, 0, 0, -cam.shiftX, -cam.shiftY, (LONTANO + VICINO) * nf, -1, 0, 0, 2 * LONTANO * VICINO * nf, 0];
    cam.vp = prodotto(P, V); cam.occhio = e; cam.base = { R, UU, B, f, asp };
  }
  cam.raggio = (px, py) => {
    const { R, UU, B, f, asp } = cam.base;
    const nx = (px / cam.w * 2 - 1 - cam.shiftX) * asp / f, ny = (1 - py / cam.h * 2 - cam.shiftY) / f;
    const v = [0, 1, 2].map(k => R[k] * nx + UU[k] * ny - B[k]), l = Math.hypot(...v);
    return { o: cam.occhio, v: v.map(c => c / l) };
  };
  cam.suolo = (px, py) => {
    const { o, v } = cam.raggio(px, py);
    if (v[1] > -1e-3) return null;
    const t = -o[1] / v[1];
    return [o[0] + v[0] * t, o[2] + v[2] * t];
  };
  cam.schermo = (x, y, z) => {
    const m = cam.vp, w = m[3] * x + m[7] * y + m[11] * z + m[15];
    return w <= 0 ? null : [((m[0] * x + m[4] * y + m[8] * z + m[12]) / w * .5 + .5) * cam.w, (.5 - (m[1] * x + m[5] * y + m[9] * z + m[13]) / w * .5) * cam.h];
  };
  // Zoom ancorato: il punto sotto il cursore resta fermo. Il conto parte dalla camera che si vede (ora), non dalla meta:
  // durante l'inseguimento le due non coincidono, e mescolarle faceva scivolare la mappa.
  cam.zoom = (f, px, py) => {
    const a = px == null ? null : cam.suolo(px, py);
    meta.d = stringi(meta.d * f, LIM.dMin, LIM.dMax);
    if (a) { const s = meta.d / ora.d; meta.x = a[0] + (ora.x - a[0]) * s; meta.z = a[1] + (ora.z - a[1]) * s; }
    contieni();
  };
  // Spostamento da tastiera: avanti e di lato rispetto a come è girata la vista, in frazioni della distanza.
  cam.sposta = (lato, avanti) => {
    const passo = meta.d * .12, ca = Math.cos(meta.az), sa = Math.sin(meta.az);
    meta.x += (lato * ca - avanti * sa) * passo; meta.z += (-lato * sa - avanti * ca) * passo;
    contieni();
  };
  cam.trascina = (x0, y0, x1, y1) => {
    const a = cam.suolo(x0, y0), b = cam.suolo(x1, y1);
    if (!a || !b) return;
    meta.x += a[0] - b[0]; meta.z += a[1] - b[1]; contieni(); ora.x = meta.x; ora.z = meta.z;
  };
  cam.ruota = (da, de) => { meta.az += da; meta.el = stringi(meta.el + de, LIM.elMin, LIM.elMax); };
  aggiorna();
  return cam;
}

const SOGLIA_TOCCO = 6;   // pixel: sotto questo spostamento il dito sta toccando, non trascinando

export function comandi(el, cam, { muovi, tocco, passaggio }) {
  const dita = new Map();
  let mosso = 0, rot = false, pizzico = null;
  el.addEventListener('contextmenu', e => e.preventDefault());
  el.addEventListener('pointerdown', e => {
    try { el.setPointerCapture(e.pointerId); } catch { /* puntatore sintetico o già rilasciato */ }
    dita.set(e.pointerId, [e.offsetX, e.offsetY]);
    mosso = 0; rot = e.button === 2 || e.shiftKey || e.ctrlKey; pizzico = null;
  });
  el.addEventListener('pointermove', e => {
    const p = [e.offsetX, e.offsetY], q = dita.get(e.pointerId);
    if (!q) { if (e.pointerType === 'mouse') passaggio(p[0], p[1]); return; }
    const dx = p[0] - q[0], dy = p[1] - q[1];
    if (dita.size === 1 && mosso === 0 && Math.abs(dx) + Math.abs(dy) < SOGLIA_TOCCO) return;   // un dito che trema resta un tocco
    mosso += Math.abs(dx) + Math.abs(dy);
    dita.set(e.pointerId, p);
    if (dita.size === 2) duedita(); else if (rot) cam.ruota(-dx * .006, dy * .005); else cam.trascina(q[0], q[1], p[0], p[1]);
    muovi();
  });
  function duedita() {
    const [a, b] = [...dita.values()], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], l = Math.hypot(a[0] - b[0], a[1] - b[1]), an = Math.atan2(b[1] - a[1], b[0] - a[0]);
    if (pizzico) {
      cam.zoom(pizzico.l / l, m[0], m[1]);
      let da = an - pizzico.an; if (da > Math.PI) da -= 2 * Math.PI; if (da < -Math.PI) da += 2 * Math.PI;
      cam.ruota(da, (m[1] - pizzico.m[1]) * .004);
    }
    pizzico = { l, m, an };
  }
  const su = e => {
    const p = dita.get(e.pointerId);
    dita.delete(e.pointerId); pizzico = null;
    if (p && e.type === 'pointerup' && mosso < 8 && dita.size === 0 && !rot) tocco(p[0], p[1]);
  };
  el.addEventListener('pointerup', su); el.addEventListener('pointercancel', su);
  el.addEventListener('pointerleave', () => passaggio(null));
  el.addEventListener('wheel', e => { e.preventDefault(); cam.zoom(Math.exp(stringi(e.deltaY, -120, 120) * .0022), e.offsetX, e.offsetY); muovi(); }, { passive: false });
}
