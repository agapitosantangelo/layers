// Motore WebGL2: una colonna per cella, transizione fra due strati, selezione e soglia.
const VERT = `#version 300 es
precision highp float;
layout(location=0) in vec3 aV; layout(location=1) in vec3 aN; layout(location=2) in vec2 aPos;
layout(location=3) in float aHA; layout(location=4) in float aHB;
layout(location=5) in vec4 aCA; layout(location=6) in vec4 aCB; layout(location=7) in float aSel; layout(location=8) in float aBordi; layout(location=9) in float aDist;
uniform mat4 uVP; uniform vec2 uC; uniform float uT, uCut, uPasso, uBase, uPieno, uAlt; uniform int uHov; uniform vec3 uDim, uAcc;
out vec3 vC; out vec2 vL; out float vTop; flat out int vM; flat out float vD;
void main(){
  vec2 p = (aPos + .5) * uPasso - uC;
  float d = clamp(dot(p, vec2(.447, .894)) / 1300. + .5, 0., 1.);
  float t = smoothstep(0., 1., clamp(uT * 1.7 - d * .7, 0., 1.));
  vec4 c = mix(aCA, aCB, t);
  float spento = step(uCut, c.a) * step(uCut, .9999);
  float h = mix(aHA, aHB, t) * (1. - spento) * uAlt;
  vec3 col = mix(c.rgb, uDim, spento * .86);
  if (aSel > .5) col = mix(col, uAcc, .7);
  if (gl_InstanceID == uHov) col = mix(col, uAcc, .85);
  float luce = aN.y > .5 ? 1. : mix(.60, .86, aN.x * -.5 + aN.z * .25 + .5) * mix(.82, 1., aV.y);
  vC = col * luce; vL = aV.xz; vTop = step(.5, aN.y); vM = int(aBordi + .5); vD = aDist;
  gl_Position = uVP * vec4(p.x + aV.x * uPasso * uPieno, aV.y * (h + uBase) - uBase, p.y + aV.z * uPasso * uPieno, 1.);
}`;
// I confini si disegnano sulla faccia alta delle colonne. Da vicino seguono i lati segnati nella maschera;
// da lontano, quando una cella è più piccola di un pixel, la linea regionale si allarga alle celle vicine
// (vD = distanza in celle dal confine) così resta larga un paio di pixel. Quelle comunali svaniscono.
const FRAG = `#version 300 es
precision highp float;
in vec3 vC; in vec2 vL; in float vTop; flat in int vM; flat in float vD;
uniform vec3 uLinea, uAlone; uniform vec2 uConf;
out vec4 o;
void main(){
  vec3 c = vC;
  if ((vM != 0 || vD > 0.) && vTop > .5) {
    vec2 fw = fwidth(vL);
    float px = max(max(fw.x, fw.y), 1e-4);                             // celle per pixel
    vec4 lato = vec4(vL.y + .5, .5 - vL.x, .5 - vL.y, vL.x + .5);      // distanza da nord, est, sud, ovest
    float wr = clamp(px * mix(1.3, .8, smoothstep(.4, 2., px)), .13, 5.), wc = clamp(px * .7, .05, .5), com = 0.;
    float dr = vD > 0. ? vD - .5 : 99.;                                // centro della cella, se non tocca il confine
    for (int b = 0; b < 4; b++) {
      if ((vM & (16 << b)) != 0) dr = min(dr, lato[b]);
      else if ((vM & (1 << b)) != 0) com = max(com, 1. - smoothstep(wc - px * .5, wc + px * .5, lato[b]));
    }
    float reg = 1. - smoothstep(wr - px * .5, wr + px * .5, dr);
    float alone = 1. - smoothstep(wr * 2.1 - px * .5, wr * 2.1 + px * .5, dr);   // bordo chiaro: la linea si legge anche sul bosco
    float vicino = 1. - smoothstep(.2, .42, px);                       // i comuni solo quando la cella supera qualche pixel
    c = mix(c, uAlone, alone * uConf.x * .5);
    c = mix(c, uLinea, max(reg * uConf.x * .82, com * uConf.y * vicino * .5));
  }
  o = vec4(c, 1.);
}`;

function scatola() {
  const f = [[[-.5,1,-.5],[-.5,1,.5],[.5,1,.5],[.5,1,-.5],[0,1,0]], [[-.5,0,.5],[.5,0,.5],[.5,1,.5],[-.5,1,.5],[0,0,1]],
    [[.5,0,-.5],[-.5,0,-.5],[-.5,1,-.5],[.5,1,-.5],[0,0,-1]], [[.5,0,.5],[.5,0,-.5],[.5,1,-.5],[.5,1,.5],[1,0,0]],
    [[-.5,0,-.5],[-.5,0,.5],[-.5,1,.5],[-.5,1,-.5],[-1,0,0]]];
  const v = [], idx = [];
  f.forEach(([a, b, c, d, n], k) => {
    for (const p of [a, b, c, d]) v.push(...p, ...n);
    const o = k * 4; idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
  });
  return { v: new Float32Array(v), idx: new Uint16Array(idx) };
}

function compila(gl, tipo, src) {
  const s = gl.createShader(tipo);
  gl.shaderSource(s, src); gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
  return s;
}

const N_ATTRIBUTI = 10;

export function creaMotore(canvas, d, confini, suPerso) {
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: true, powerPreference: 'high-performance' });
  if (!gl) throw new Error('WebGL2');
  // Se il sistema toglie il contesto grafico (telefono sotto pressione, cambio di app) lo si dice, invece di lasciare la mappa vuota.
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); suPerso?.(); });
  const pr = gl.createProgram();
  gl.attachShader(pr, compila(gl, gl.VERTEX_SHADER, VERT)); gl.attachShader(pr, compila(gl, gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
  const U = Object.fromEntries(['uVP', 'uC', 'uT', 'uCut', 'uPasso', 'uBase', 'uPieno', 'uAlt', 'uHov', 'uDim', 'uAcc', 'uLinea', 'uAlone', 'uConf'].map(k => [k, gl.getUniformLocation(pr, k)]));
  const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
  const { v, idx } = scatola();
  const buf = (dati, uso = gl.STATIC_DRAW) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, dati, uso); return b; };
  buf(v);
  gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);
  const eb = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, eb); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
  const pos = new Uint16Array(d.n * 2);
  for (let i = 0; i < d.n; i++) { pos[i * 2] = d.col[i]; pos[i * 2 + 1] = d.row[i]; }
  buf(pos); gl.vertexAttribPointer(2, 2, gl.UNSIGNED_SHORT, false, 0, 0);
  const sel = buf(new Uint8Array(d.n), gl.DYNAMIC_DRAW); gl.vertexAttribPointer(7, 1, gl.UNSIGNED_BYTE, false, 0, 0);
  buf(confini.maschera); gl.vertexAttribPointer(8, 1, gl.UNSIGNED_BYTE, false, 0, 0);
  buf(confini.distanza); gl.vertexAttribPointer(9, 1, gl.UNSIGNED_BYTE, false, 0, 0);
  for (let k = 0; k < N_ATTRIBUTI; k++) { gl.enableVertexAttribArray(k); if (k > 1) gl.vertexAttribDivisor(k, 1); }

  const strati = new Map();
  const lega = (nome, hLoc, cLoc) => {
    const s = strati.get(nome);
    gl.bindBuffer(gl.ARRAY_BUFFER, s.h); gl.vertexAttribPointer(hLoc, 1, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, s.c); gl.vertexAttribPointer(cLoc, 4, gl.UNSIGNED_BYTE, true, 0, 0);
  };
  return {
    gl,
    strato(nome, altezze, colori) {
      const s = strati.get(nome);
      if (!s) { strati.set(nome, { h: buf(altezze, gl.DYNAMIC_DRAW), c: buf(colori, gl.DYNAMIC_DRAW) }); return; }
      if (altezze) { gl.bindBuffer(gl.ARRAY_BUFFER, s.h); gl.bufferSubData(gl.ARRAY_BUFFER, 0, altezze); }
      if (colori) { gl.bindBuffer(gl.ARRAY_BUFFER, s.c); gl.bufferSubData(gl.ARRAY_BUFFER, 0, colori); }
    },
    coppia(a, b) { gl.bindVertexArray(vao); lega(a, 3, 5); lega(b, 4, 6); },
    selezione(arr) { gl.bindBuffer(gl.ARRAY_BUFFER, sel); gl.bufferSubData(gl.ARRAY_BUFFER, 0, arr); },
    misura(w, h, dpr) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); gl.viewport(0, 0, canvas.width, canvas.height); },
    disegna(vp, st) {
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.useProgram(pr); gl.bindVertexArray(vao);
      gl.uniformMatrix4fv(U.uVP, false, vp); gl.uniform2f(U.uC, d.w * d.passo / 2, d.h * d.passo / 2);
      gl.uniform1f(U.uT, st.t); gl.uniform1f(U.uCut, st.cut); gl.uniform1f(U.uPasso, d.passo); gl.uniform1f(U.uBase, st.base);
      gl.uniform1f(U.uPieno, st.pieno); gl.uniform1f(U.uAlt, st.alt); gl.uniform1i(U.uHov, st.hover);
      gl.uniform3fv(U.uDim, st.dim); gl.uniform3fv(U.uAcc, st.acc); gl.uniform3fv(U.uLinea, st.linea); gl.uniform3fv(U.uAlone, st.alone); gl.uniform2fv(U.uConf, st.conf);
      gl.drawElementsInstanced(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0, d.n);
    },
  };
}

// Stessa onda dello shader, per fermare una transizione a metà e ripartire da lì.
export function onda(d, i, T) {
  const x = (d.col[i] + .5) * d.passo - d.w * d.passo / 2, z = (d.row[i] + .5) * d.passo - d.h * d.passo / 2;
  const r = Math.min(1, Math.max(0, (x * .447 + z * .894) / 1300 + .5));
  const t = Math.min(1, Math.max(0, T * 1.7 - r * .7));
  return t * t * (3 - 2 * t);
}
