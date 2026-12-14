// Ingrandimento delle sezioni sui dispositivi touch: un tocco apre il riquadro al centro, un altro lo chiude.
// Si mostra una copia, così il riquadro vero (gestito da React) non viene spostato.
let close: (() => void) | null = null;

export function zoom(tile: HTMLElement, app: HTMLElement) {
  if (close) return;
  const r = tile.getBoundingClientRect(), w = tile.offsetWidth, h = tile.offsetHeight;
  const copy = tile.cloneNode(true) as HTMLElement;
  copy.querySelectorAll(".sp-fxl").forEach(e => e.remove());
  copy.removeAttribute("data-gd-enter"); copy.removeAttribute("data-tilt");
  Object.assign(copy.style, { width: `${w}px`, height: `${h}px`, margin: "0", transform: "none", translate: "none", scale: "1", opacity: "1", contentVisibility: "visible" });
  copy.setAttribute("inert", "");

  const layer = document.createElement("div");
  layer.className = "sp-zoom"; layer.tabIndex = -1;
  layer.setAttribute("role", "dialog"); layer.setAttribute("aria-modal", "true");
  layer.setAttribute("aria-label", `${tile.querySelector("h2, .gd-metric-head span")?.textContent ?? "Sezione"}: tocca per chiudere`);
  const box = document.createElement("div");
  box.className = "sp-zoom-box";
  Object.assign(box.style, { left: `${r.left + r.width / 2 - w / 2}px`, top: `${r.top + r.height / 2 - h / 2}px`, width: `${w}px`, height: `${h}px`, borderRadius: getComputedStyle(tile).borderRadius });

  // stessi contenitori (senza ingombro) del riquadro originale, così la copia mantiene i suoi stili
  let inner: HTMLElement = copy;
  for (let p = tile.parentElement; p && p !== app; p = p.parentElement) {
    const shell = document.createElement("div");
    shell.className = p.className; shell.style.display = "contents";
    shell.appendChild(inner); inner = shell;
  }
  const hint = document.createElement("p");
  hint.className = "sp-zoom-hint"; hint.textContent = "Tocca per chiudere";
  box.appendChild(inner); layer.append(box, hint); app.appendChild(layer);

  // abbastanza grande da leggersi, sempre dentro lo schermo
  const s = Math.min((innerWidth - 20) / w, (innerHeight - 130) / h, 1.9);
  const open = `translate(${innerWidth / 2 - (r.left + r.width / 2)}px, ${innerHeight / 2 - (r.top + r.height / 2)}px) scale(${s})`;
  const move = box.animate([{ transform: "none" }, { transform: open }], { duration: 380, easing: "cubic-bezier(.2,1.25,.4,1)", fill: "forwards" });
  layer.animate([{ backgroundColor: "rgb(0 0 0 / 0%)" }, { backgroundColor: "rgb(0 0 0 / 68%)" }], { duration: 250, fill: "forwards" });
  layer.focus({ preventScroll: true });

  const key = (e: KeyboardEvent) => { if (e.key === "Escape") close?.(); };
  const done = () => { close?.(); };
  close = () => {
    close = null;
    removeEventListener("keydown", key); removeEventListener("hashchange", done); removeEventListener("resize", done);
    hint.remove(); layer.style.pointerEvents = "none";
    move.reverse();
    layer.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, fill: "forwards" });
    setTimeout(() => layer.remove(), 320);
  };
  // un doppio tocco non deve aprire e richiudere subito
  const opened = performance.now();
  layer.addEventListener("click", e => { e.stopPropagation(); if (performance.now() - opened > 350) close?.(); });
  layer.addEventListener("touchmove", e => e.preventDefault(), { passive: false });
  addEventListener("keydown", key); addEventListener("hashchange", done); addEventListener("resize", done);
}
