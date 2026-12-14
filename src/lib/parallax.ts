// Parallasse 3D: profondità dello sfondo, inclinazione sotto dito/mouse e durante lo scorrimento.
import { useEffect, type RefObject } from "react";

const CARDS = ".gd-panel:not(.gd-activity), .gd-metric";
const clamp = (v: number) => Math.max(-1, Math.min(1, v));

export function useParallax(root: RefObject<HTMLDivElement | null>, dep: unknown, enabled: boolean) {
  useEffect(() => {
    const app = root.current;
    if (!app || !enabled || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // Su touch i riquadri restano dritti: Safari aggiorna lo scorrimento in ritardo e li lascia storti.
    const touch = matchMedia("(hover: none)").matches;
    let card: HTMLElement | null = null, frame = 0, px = 0, py = 0, moved = false;

    const reset = () => { card?.style.removeProperty("--rx"); card?.style.removeProperty("--ry"); card?.removeAttribute("data-tilt"); card = null; };
    const paint = () => {
      frame = 0;
      // le variabili vanno solo sui livelli di sfondo: sulla radice ricalcolerebbero tutta la pagina
      const sy = String(Math.round(scrollY + (app.querySelector(".gd-stage-scroll")?.scrollTop ?? 0)));
      app.querySelectorAll<HTMLElement>(".sp-bg, .sp-depth").forEach(l => {
        if (moved) { l.style.setProperty("--mx", clamp(px / innerWidth * 2 - 1).toFixed(3)); l.style.setProperty("--my", clamp(py / innerHeight * 2 - 1).toFixed(3)); }
        l.style.setProperty("--sy", sy);
      });
      // le schede vicine ai bordi si piegano all'indietro, al centro sono piatte
      // prima tutte le misure, poi le scritture
      if (touch) return;
      [...app.querySelectorAll<HTMLElement>(CARDS)].filter(el => !el.closest(".sp-manage")).map(el => [el, el.getBoundingClientRect()] as const).forEach(([el, r]) => {
        const d = clamp((r.top + r.height / 2 - innerHeight / 2) / (innerHeight / 2 + r.height / 2));
        el.style.setProperty("--scr", `${(Math.sign(d) * Math.max(0, Math.abs(d) - .25) * 14).toFixed(2)}deg`);
      });
    };
    const ask = () => { frame ||= requestAnimationFrame(paint); };
    const move = (e: PointerEvent) => {
      px = e.clientX; py = e.clientY; moved = true; ask();
      if (touch) return;
      const next = (e.target as Element).closest?.<HTMLElement>(CARDS) ?? null;
      if (next !== card) reset();
      if (!next || next.closest(".sp-manage")) return;
      card = next;
      const r = card.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      const max = Math.min(9, 2600 / r.width); // le schede larghe si muovono meno
      card.style.setProperty("--rx", `${((.5 - y) * max).toFixed(2)}deg`);
      card.style.setProperty("--ry", `${((x - .5) * max).toFixed(2)}deg`);
      card.style.setProperty("--gx", `${(x * 100).toFixed(0)}%`);
      card.style.setProperty("--gy", `${(y * 100).toFixed(0)}%`);
      card.dataset.tilt = "1";
    };
    const up = (e: PointerEvent) => { if (e.pointerType !== "mouse") reset(); };

    app.addEventListener("pointerdown", move, { passive: true });
    app.addEventListener("pointermove", move, { passive: true });
    app.addEventListener("pointerup", up); app.addEventListener("pointercancel", up); app.addEventListener("pointerleave", reset);
    addEventListener("scroll", ask, { passive: true, capture: true }); addEventListener("resize", ask);
    const t = setTimeout(ask, 900); // dopo l'animazione d'ingresso
    ask();
    return () => {
      clearTimeout(t); cancelAnimationFrame(frame); reset();
      app.removeEventListener("pointerdown", move); app.removeEventListener("pointermove", move);
      app.removeEventListener("pointerup", up); app.removeEventListener("pointercancel", up); app.removeEventListener("pointerleave", reset);
      removeEventListener("scroll", ask, { capture: true }); removeEventListener("resize", ask);
    };
  }, [root, dep, enabled]);
}
