// Effetti di contorno: onda al tocco e pioggia di monete quando salvi una spesa.
import { zoom } from "./zoom";

const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
function spawn(cls: string, style: Record<string, string>, ms: number, text = "") {
  const e = document.createElement("i");
  e.className = cls; e.textContent = text; e.setAttribute("aria-hidden", "true");
  Object.entries(style).forEach(([k, v]) => e.style.setProperty(k, v));
  document.body.appendChild(e); setTimeout(() => e.remove(), ms);
}
export function coinBurst() {
  if (calm()) return;
  for (let i = 0; i < 26; i++) spawn("sp-coin", {
    "--dx": `${(Math.random() - .5) * 340}px`, "--up": `${-120 - Math.random() * 240}px`,
    "--r": `${(Math.random() - .5) * 900}deg`, "animation-delay": `${Math.random() * .18}s`,
  }, 1600, "€");
}
addEventListener("pointerdown", e => {
  if (calm() || !(e.target as Element).closest?.("button, .gd-dock a")) return;
  spawn("sp-ripple", { left: `${e.clientX}px`, top: `${e.clientY}px` }, 600);
}, { passive: true, capture: true });

/* ---------- Effetti sui riquadri ---------- */
const TILES = ".gd-metric, .gd-balance, .gd-panel";
const fxOn = (el: Element) => !calm() && el.closest<HTMLElement>(".gd-app")?.dataset.fx === "1";
// Strato temporaneo sopra il riquadro: si rimuove da solo, così a riposo non costa nulla.
function layer(tile: Element, kind: string, ms: number, style: Record<string, string> = {}) {
  tile.querySelector(`:scope > .sp-fxl.${kind}`)?.remove();
  const e = document.createElement("span");
  e.className = `sp-fxl ${kind}`; e.setAttribute("aria-hidden", "true");
  Object.entries(style).forEach(([k, v]) => e.style.setProperty(k, v));
  tile.appendChild(e); setTimeout(() => e.remove(), ms);
}
function burst(tile: Element, x: number, y: number) {
  const r = tile.getBoundingClientRect();
  layer(tile, "sp-wave", 800, { "--x": `${x - r.left}px`, "--y": `${y - r.top}px` });
  layer(tile, "sp-edge", 1100);
  tile.querySelector(".gd-metric-icon")?.animate(
    [{ rotate: "0deg", scale: "1" }, { rotate: "-16deg", scale: "1.35" }, { rotate: "12deg", scale: "1.2" }, { rotate: "0deg", scale: "1" }],
    { duration: 600, easing: "ease-out" });
}
addEventListener("click", ev => {
  const t = ev.target as Element;
  if (t.closest("button, a, input, select, label, form")) return;
  const tile = t.closest<HTMLElement>(TILES);
  if (!tile || tile.closest(".sp-zoom") || !fxOn(tile)) return;
  // sul touch il tocco apre la sezione ingrandita (in Gestione ci sono solo moduli, lì resta l'onda)
  if (matchMedia("(hover: none)").matches && !tile.closest(".sp-manage")) zoom(tile, tile.closest<HTMLElement>(".gd-app")!);
  else burst(tile, ev.clientX, ev.clientY);
});
// Col mouse lo stesso effetto parte entrando nel riquadro (non a ogni movimento al suo interno).
addEventListener("pointerover", ev => {
  if (ev.pointerType !== "mouse") return;
  const tile = (ev.target as Element).closest?.(TILES);
  if (!tile || (ev.relatedTarget instanceof Node && tile.contains(ev.relatedTarget)) || !fxOn(tile)) return;
  if (!tile.querySelector(":scope > .sp-edge")) burst(tile, ev.clientX, ev.clientY);
}, { passive: true });
// Safari applica :active solo se c'è un ascoltatore touch
addEventListener("touchstart", () => {}, { passive: true });

// Riflesso per i riquadri già in vista, entrata a molla per quelli che compaiono scorrendo.
const seen = new WeakSet<Element>(), first = new WeakSet<Element>();
const io = new IntersectionObserver(entries => {
  let n = 0;
  entries.forEach(({ target, isIntersecting }) => {
    const initial = !first.has(target); first.add(target);
    if (!isIntersecting) return;
    io.unobserve(target);
    if (!fxOn(target)) return;
    const delay = n++ * 90;
    if (!initial && !matchMedia("(hover: none)").matches) target.animate(
      [{ opacity: 0, translate: "0 34px", scale: ".92" }, { opacity: 1, translate: "0 0", scale: "1" }],
      { duration: 520, delay, easing: "cubic-bezier(.2,1.3,.4,1)", fill: "backwards" });
    if (target.matches(".gd-metric, .gd-balance")) layer(target, "sp-shine", 1500 + delay, { "--delay": `${delay + 250}ms` });
  });
}, { threshold: .12 });
const watch = () => document.querySelectorAll(TILES).forEach(el => { if (!seen.has(el)) { seen.add(el); io.observe(el); } });
// solo quando arriva un elemento nuovo: i contatori animati cambiano testo a ogni fotogramma
new MutationObserver(list => {
  if (list.some(m => [...m.addedNodes].some(n => n instanceof Element && !n.classList.contains("sp-fxl")))) watch();
}).observe(document.body, { childList: true, subtree: true });
watch();
