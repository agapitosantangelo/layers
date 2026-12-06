// Piccolo costruttore di elementi.
export function el(tag, attr = {}, ...figli) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attr)) {
    if (v == null || v === false) continue;
    if (k === 'class') e.className = v;
    else if (k === 'text') e.textContent = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...figli.flat(Infinity).filter(f => f != null && f !== false));
  return e;
}
export const svuota = e => { while (e.firstChild) e.firstChild.remove(); return e; };
