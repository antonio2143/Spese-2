// Primitive del componente glassy-dashboard, adattate a dati generici (euro, N serie).
import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { X, type LucideIcon } from "lucide-react";
import "@fontsource-variable/figtree/wght.css";
import "@fontsource-variable/bricolage-grotesque/wght.css";
import "./glassy-dashboard.css";

export const eur = (v: number) => v.toLocaleString("it-IT", { style: "currency", currency: "EUR" });
const short = (v: number) => v >= 1000 ? `${(v / 1000).toLocaleString("it-IT", { maximumFractionDigits: 1 })}k` : String(Math.round(v));

export const fmt = { eur, number: (v: number) => String(Math.round(v)) };
export type CountFormat = keyof typeof fmt;

export function Counter({ value, format = "eur" }: { value: number; format?: CountFormat }) {
  return <>
    <span data-gd-count={value} data-format={format} aria-hidden="true">{fmt[format](value)}</span>
    <span className="gd-sr">{fmt[format](value)}</span>
  </>;
}

export function Panel({ title, subtitle, action, className = "", children }: {
  title: string; subtitle?: string; action?: ReactNode; className?: string; children: ReactNode;
}) {
  return <section className={`gd-panel ${className}`} data-gd-enter>
    <header className="gd-panel-head">
      <div><h2>{title}</h2>{subtitle && <p>{subtitle}</p>}</div>{action}
    </header>
    {children}
  </section>;
}

export function Metric({ title, icon, value, format, detail, tone }: {
  title: string; icon: ReactNode; value: number; format?: CountFormat; detail?: ReactNode; tone?: "teal";
}) {
  return <article className="gd-metric" data-tone={tone} data-gd-enter>
    <div className="gd-metric-head"><span>{title}</span><span className="gd-metric-icon" aria-hidden="true">{icon}</span></div>
    <strong className="gd-metric-value"><Counter value={value} format={format} /></strong>
    <div className="gd-metric-caption"><span>{detail}</span></div>
  </article>;
}

export function BarChart({ items, title }: { items: { label: string; value: number }[]; title: string }) {
  const [active, setActive] = useState<number | null>(null);
  const max = Math.max(1, ...items.map(i => i.value)) * 1.08;
  const sel = active === null ? undefined : items[active];
  return <figure aria-label={title}>
    <div className="gd-stack-meta"><span className="gd-chart-readout">{sel ? `${sel.label} · ${eur(sel.value)}` : "Tocca una barra"}</span></div>
    <div className="gd-stack-plot" style={{ "--gd-series-count": items.length } as CSSProperties}>
      {items.map((item, i) => <button type="button" className="gd-stack-column" key={i} aria-pressed={active === i}
        aria-label={`${item.label}: ${eur(item.value)}`} onClick={() => setActive(i)} onMouseEnter={() => setActive(i)}>
        <span className="gd-stack-track" aria-hidden="true">
          <span className="gd-stack-bar" style={{ height: `${Math.max(0, item.value) / max * 100}%` }}>
            <i data-tone="teal" style={{ flexGrow: 1 }} />
          </span>
        </span>
        <span className="gd-stack-label" aria-hidden="true">{item.label}</span>
      </button>)}
    </div>
  </figure>;
}

type Point = [number, number];
const curve = (pts: Point[]) => pts.reduce((d, [x, y], i) => {
  if (!i) return `M ${x} ${y}`;
  const [px, py] = pts[i - 1], m = (x + px) / 2;
  return `${d} C ${m} ${py}, ${m} ${y}, ${x} ${y}`;
}, "");

export function TrendChart({ labels, a, b, names }: { labels: string[]; a: number[]; b: number[]; names: [string, string] }) {
  const fill = `fill-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const [active, setActive] = useState<number | null>(null);
  const w = 600, h = 204;
  const max = Math.max(100, ...a, ...b) * 1.14;
  const pts = (v: number[]): Point[] => v.map((n, i) => [i * w / Math.max(1, v.length - 1), h - Math.max(0, n) / max * h]);
  const pa = pts(a), pb = pts(b), line = curve(pa);
  const ticks = [1, .75, .5, .25, 0];
  return <figure aria-label={`${names[0]} e ${names[1]} per periodo`}>
    <div className="gd-revenue-main">
      <div className="gd-chart-y" aria-hidden="true">{ticks.map(t => <span key={t}>{short(max * t)}</span>)}</div>
      <div className="gd-line-plot">
        <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" aria-hidden="true">
          <defs><linearGradient id={fill} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="var(--gd-coral)" stopOpacity=".3" /><stop offset="1" stopColor="var(--gd-coral)" stopOpacity=".02" />
          </linearGradient></defs>
          {ticks.map((_, i) => <line className="gd-grid-line" key={i} x1="0" x2={w} y1={h * i / 4} y2={h * i / 4} />)}
          <g className="gd-line-reveal">
            <path d={`${line} L ${w} ${h} H 0 Z`} fill={`url(#${fill})`} />
            <path className="gd-chart-path" data-tone="coral" d={line} />
            <path className="gd-chart-path" data-tone="ink" d={curve(pb)} />
          </g>
          {active !== null && <line className="gd-line-cursor" x1={pa[active][0]} x2={pa[active][0]} y1="0" y2={h} />}
        </svg>
        <div className="gd-chart-zones">{labels.map((l, i) => <button type="button" key={i} aria-label={`${l}: ${names[0]} ${eur(a[i])}, ${names[1]} ${eur(b[i])}`}
          onClick={() => setActive(i)} onMouseEnter={() => setActive(i)} />)}</div>
        {active !== null && <div className="gd-line-tooltip" style={{ "--gd-tooltip-x": `${active / (labels.length - 1) * 100}%` } as CSSProperties}>
          <strong>{labels[active]}</strong><span>{names[0]} <b>{eur(a[active])}</b></span><span>{names[1]} <b>{eur(b[active])}</b></span>
        </div>}
      </div>
    </div>
    <div className="gd-chart-axis" aria-hidden="true">{labels.map((l, i) => <span key={i}>{l}</span>)}</div>
  </figure>;
}

export function Donut({ parts }: { parts: { label: string; value: number; color: string }[] }) {
  const [active, setActive] = useState<number | null>(null);
  const total = parts.reduce((s, p) => s + p.value, 0);
  const i = active !== null && active < parts.length ? active : null;
  let off = 0;
  return <div className="gd-device">
    <div className="gd-device-ring">
      <svg viewBox="0 0 124 124" aria-hidden="true">
        <circle cx="62" cy="62" r="47" fill="none" stroke="var(--gd-track)" strokeWidth="14" />
        <g transform="rotate(-90 62 62)">{parts.map((p, k) => {
          const r = p.value / total * 100, o = off; off += r;
          return <circle key={k} cx="62" cy="62" r="47" pathLength="100" fill="none" strokeWidth="14" stroke={p.color}
            opacity={i !== null && i !== k ? .29 : 1} strokeDasharray={`${Math.max(0, r - .8)} 100`} strokeDashoffset={-o} />;
        })}</g>
      </svg>
      <div className="gd-device-total"><strong style={{ fontSize: 17 }}>{eur(i === null ? total : parts[i].value)}</strong><span>{i === null ? "Totale" : parts[i].label}</span></div>
    </div>
    <div className="gd-device-list">{parts.map((p, k) => <button type="button" key={k} className="sp-cat-row" aria-pressed={i === k} onClick={() => setActive(i === k ? null : k)}>
      <span><i style={{ background: p.color }} />{p.label}</span>
      <span className="gd-mix-track" aria-hidden="true"><i className="gd-fill" style={{ width: `${p.value / total * 100}%`, background: p.color }} /></span>
      <strong>{Math.round(p.value / total * 100)}%</strong>
    </button>)}</div>
    {!parts.length && <p className="gd-empty">Nessuna spesa in questo periodo.</p>}
  </div>;
}

export type DockView<T extends string> = { id: T; label: string; icon: LucideIcon };

export function Dock<T extends string>({ views, active, side = false, select }: {
  views: readonly DockView<T>[]; active: T; side?: boolean; select: (v: T) => void;
}) {
  const nav = useRef<HTMLElement>(null), marker = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const box = nav.current, ind = marker.current;
    if (!box || !ind) return;
    const adjust = () => {
      const c = box.querySelector<HTMLElement>('[aria-current="page"]');
      if (!c) return;
      Object.assign(ind.style, { width: `${c.offsetWidth}px`, height: `${c.offsetHeight}px`, transform: `translate(${c.offsetLeft}px, ${c.offsetTop}px)` });
      ind.dataset.ready = "true";
    };
    const ro = new ResizeObserver(adjust);
    ro.observe(box); box.querySelectorAll("a").forEach(a => ro.observe(a)); adjust();
    return () => ro.disconnect();
  }, [active]);
  // lente: le icone crescono vicino al puntatore; col dito si può scorrere fino alla sezione voluta
  const from = useRef<string | null>(null);
  const magnify = (e: React.PointerEvent) => {
    const box = nav.current;
    if (!box || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const r = box.getBoundingClientRect();
    box.style.setProperty("--gx", `${e.clientX - r.left}px`); box.style.setProperty("--gy", `${e.clientY - r.top}px`);
    box.querySelectorAll("a").forEach(a => {
      const b = a.getBoundingClientRect();
      const d = side ? Math.abs(e.clientY - b.top - b.height / 2) : Math.abs(e.clientX - b.left - b.width / 2);
      a.style.setProperty("--k", Math.max(0, 1 - d / 100).toFixed(3));
    });
    box.dataset.hot = "1";
  };
  const calm = () => { const box = nav.current; if (!box) return; delete box.dataset.hot; box.querySelectorAll("a").forEach(a => a.style.removeProperty("--k")); };
  const release = (e: React.PointerEvent) => {
    if (e.pointerType === "mouse") return;
    const id = document.elementFromPoint(e.clientX, e.clientY)?.closest("a")?.getAttribute("href")?.slice(1);
    if (id && from.current && id !== from.current && views.some(v => v.id === id)) select(id as T);
    calm();
  };
  return <nav onPointerDown={e => { from.current = (e.target as Element).closest("a")?.getAttribute("href")?.slice(1) ?? null; magnify(e); }}
    onPointerMove={magnify} onPointerUp={release} onPointerCancel={calm} onPointerLeave={calm} ref={nav} className={`gd-dock ${side ? "gd-dock-side" : "gd-dock-bottom"}`} aria-label={side ? "Scorciatoie" : "Sezioni"}>
    <span ref={marker} className="gd-dock-indicator" aria-hidden="true" />
    {views.map(({ id, label, icon: Icon }) => <a href={`#${id}`} key={id} aria-label={label} aria-current={active === id ? "page" : undefined}
      onClick={e => { e.preventDefault(); select(id); }}>
      <Icon aria-hidden="true" />
      <span className="gd-dock-text" aria-hidden="true">{label}</span><span className="gd-dock-short" aria-hidden="true">{label}</span>
      {side && <span className="gd-dock-tip" aria-hidden="true">{label}</span>}
    </a>)}
  </nav>;
}

export function Dialog({ title, children, close }: { title: string; children: ReactNode; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => { if (!ref.current?.open) ref.current?.showModal(); }, []);
  return <dialog className="gd-dialog" ref={ref} aria-labelledby={id} onClose={close}
    onClick={e => { if (e.target === e.currentTarget) e.currentTarget.close(); }}>
    <section className="gd-dialog-inner">
      <header><h2 id={id}>{title}</h2><button type="button" className="gd-icon-button" aria-label="Chiudi" onClick={close}><X aria-hidden="true" /></button></header>
      {children}
    </section>
  </dialog>;
}
