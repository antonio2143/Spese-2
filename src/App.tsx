import { useEffect, useDeferredValue, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { useGSAP } from "@gsap/react";
import { gsap } from "gsap";
import { ArrowDownRight, ArrowUpRight, BarChart3, CalendarDays, ChevronLeft, ChevronRight, CircleDollarSign, Download, Filter, LayoutDashboard, Lock, Moon, Plus, Search, Settings2, Sun, Trash2, TrendingUp, Upload, Wallet, Zap } from "lucide-react";
import { BarChart, Counter, Dialog, Dock, Donut, Metric, Panel, TrendChart, eur, fmt, type CountFormat } from "@/components/ui/glassy-dashboard";
import * as S from "@/lib/store";
import { useParallax } from "@/lib/parallax";
import { coinBurst } from "@/lib/fx";

gsap.registerPlugin(useGSAP);

const SKINS = [["sabbia", "Sabbia", "#ab8e76", "#09644f"], ["oceano", "Oceano", "#6f9fc4", "#0b5c8f"], ["foresta", "Foresta", "#7d9e7a", "#2f6b2a"], ["lavanda", "Lavanda", "#a393c8", "#5b3fa0"], ["pesca", "Pesca", "#e3a08a", "#b0452f"], ["grafite", "Grafite", "#8d9096", "#34383f"]] as const;
const MODES = [["auto", "Automatico"], ["light", "Chiaro"], ["dark", "Scuro"]] as const;
const on = (k: string) => S.ls(k) !== "0";

function Themes() {
  S.useStore();
  const skin = S.ls("spese.tema") || "sabbia", mode = S.ls("spese.theme") || "auto";
  return <Panel title="Temi" subtitle="Aspetto, colori ed effetti" className="sp-themes">
    <div className="gd-period sp-modes" role="group" aria-label="Aspetto">{MODES.map(([id, n]) => <button type="button" key={id} aria-pressed={mode === id} onClick={() => S.setPref("spese.theme", id)}>{n}</button>)}</div>
    <div className="sp-skins" role="group" aria-label="Colori">{SKINS.map(([id, n, a, b]) => <button type="button" key={id} aria-pressed={skin === id} onClick={() => S.setPref("spese.tema", id)}>
      <span style={{ background: `linear-gradient(135deg, ${a} 50%, ${b} 50%)` }} aria-hidden="true" />{n}</button>)}</div>
    {([["spese.monete", "Monete sullo sfondo"], ["spese.3d", "Effetti 3D e parallasse"]] as const).map(([k, n]) =>
      <label className="sp-switch" key={k}>{n}<input type="checkbox" role="switch" checked={on(k)} onChange={e => S.setPref(k, e.target.checked ? "1" : "0")} /></label>)}
  </Panel>;
}

// monete su tre profondità: posizione, dimensione, spostamento, sfocatura
const COINS = [["6%", "14%", "54px", 30, "1", "7s"], ["80%", "9%", "34px", 16, ".7", "9s"], ["86%", "52%", "78px", 55, ".9", "8s"], ["-3%", "63%", "96px", 70, ".65", "11s"], ["62%", "84%", "46px", 24, "1", "6s"], ["30%", "38%", "24px", 10, ".6", "10s"]] as const;

const views = [
  { id: "home", label: "Home", icon: LayoutDashboard },
  { id: "calendario", label: "Calendario", icon: CalendarDays },
  { id: "statistiche", label: "Statistiche", icon: BarChart3 },
  { id: "gestione", label: "Gestione", icon: Settings2 },
] as const;
type View = typeof views[number]["id"];
const route = (): View => views.find(v => "#" + v.id === location.hash)?.id ?? "home";
type Edit = Partial<S.Item> | null;

const catOf = (cats: S.Cat[], id: string) => cats.find(c => c.id === id) ?? cats.find(c => c.id === "altro")!;
const dayName = (d: string) => new Date(d + "T12:00").toLocaleDateString("it-IT", { weekday: "short", day: "numeric", month: "short" });
const signed = (v: number) => v < 0 ? "+" + eur(-v) : eur(v);
const byCat = (items: S.Item[], cats: S.Cat[]) => {
  const m = new Map<string, number>();
  items.forEach(x => { const id = catOf(cats, x.cat).id; m.set(id, (m.get(id) ?? 0) + x.amount); });
  return [...m].filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]).map(([id, v]) => { const c = catOf(cats, id); return { id, label: c.n, value: v, color: c.c, budget: c.b }; });
};
const ARTIFACT = import.meta.env.VITE_ARTIFACT === "1";
// Conferma a doppio tocco: confirm() non funziona dentro un artefatto.
function sure(e: React.MouseEvent<HTMLElement>) {
  const b = e.currentTarget;
  if (b.dataset.arm) { delete b.dataset.arm; return true; }
  b.dataset.arm = "1"; setTimeout(() => delete b.dataset.arm, 3500); return false;
}
async function download(name: string, text: string, type: string) {
  if (ARTIFACT) {
    const d = await (window as any).claude?.use("downloads");
    if (d) { try { await d.save({ filename: name, data: text }); } catch { /* annullato */ } return; }
  }
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = Object.assign(document.createElement("a"), { href: url, download: name });
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000);
}

function ItemRows({ items, cats, edit, empty }: { items: S.Item[]; cats: S.Cat[]; edit: (x: S.Item) => void; empty: string }) {
  if (!items.length) return <p className="gd-empty">{empty}</p>;
  return <ul className="sp-list">{items.map(x => {
    const c = catOf(cats, x.cat), sub = c.s.find(z => z.id === x.sub);
    return <li key={x.id}><button type="button" onClick={() => edit(x)}>
      <span className="sp-ico" style={{ "--c": c.c } as CSSProperties} aria-hidden="true">{S.EMOJI[c.i] ?? "•"}</span>
      <span className="sp-txt"><strong>{x.note || c.n}</strong><small>{c.n}{sub ? ` · ${sub.n}` : ""} · {dayName(x.date)}</small></span>
      <b data-ref={x.amount < 0}>{signed(x.amount)}</b>
    </button></li>;
  })}</ul>;
}

function Movements({ items, cats, edit }: { items: S.Item[]; cats: S.Cat[]; edit: (x: S.Item) => void }) {
  const [q, setQ] = useState(""), [cat, setCat] = useState("");
  const [all, setAll] = useState(false);
  const t = useDeferredValue(q).trim().toLowerCase();
  const show = items.filter(x => (!cat || x.cat === cat) && (!t || `${x.note} ${catOf(cats, x.cat).n} ${x.amount}`.toLowerCase().includes(t)));
  return <Panel title="Movimenti" className="gd-activity" action={<div className="gd-table-tools">
    <label className="gd-search"><Search aria-hidden="true" /><input type="search" placeholder="Cerca" aria-label="Cerca movimenti" value={q} onChange={e => setQ(e.target.value)} /></label>
    <label className="gd-filter"><Filter aria-hidden="true" /><select aria-label="Filtra per categoria" value={cat} onChange={e => setCat(e.target.value)}>
      <option value="">Tutte</option>{cats.map(c => <option key={c.id} value={c.id}>{c.n}</option>)}</select></label>
  </div>}>
    <ItemRows items={all ? show : show.slice(0, 12)} cats={cats} edit={edit} empty="Nessun movimento." />
    {show.length > 12 && <button type="button" className="gd-secondary sp-wide" onClick={() => setAll(!all)}>{all ? "Mostra meno" : `Vedi tutti (${show.length})`}</button>}
  </Panel>;
}

function Home({ month, go, edit }: { month: string; go: (v: View) => void; edit: (e: Edit) => void }) {
  const { data } = S.useStore();
  const { items, cats, budget } = data;
  const mi = items.filter(x => S.inP(x.date, month)).sort((a, b) => b.date.localeCompare(a.date) || (b.ts ?? 0) - (a.ts ?? 0));
  const tot = S.sum(mi), prev = S.sum(items.filter(x => S.inP(x.date, S.shiftMonth(month, -1))));
  const isCur = month === S.periodOf(S.today()), nd = S.pDays(month);
  const td = isCur ? Math.round((+new Date(S.today() + "T00:00") - +S.pStart(month)) / 864e5) + 1 : nd;
  const d7 = Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - 6 + i); return { label: d.toLocaleDateString("it-IT", { weekday: "short" }), value: S.sum(items.filter(x => x.date === S.iso(d))) }; });
  const todayItems = items.filter(x => x.date === S.today());
  const inc = S.sum(data.inc.filter(x => S.inP(x.date, month)));
  const top = byCat(mi, cats);
  const delta = prev > 0 ? (tot - prev) / prev * 100 : null;
  const upcoming = data.rec.map(r => { const n = new Date(); let d = new Date(n.getFullYear(), n.getMonth(), Math.min(r.day, new Date(n.getFullYear(), n.getMonth() + 1, 0).getDate())); if (S.iso(d) <= S.today()) d = new Date(n.getFullYear(), n.getMonth() + 1, Math.min(r.day, new Date(n.getFullYear(), n.getMonth() + 2, 0).getDate())); return { r, d: S.iso(d) }; }).sort((a, b) => a.d.localeCompare(b.d)).slice(0, 3);
  return <div className="gd-command-grid">
    <Panel title={`Speso · ${S.pLabel(month)}`} className="gd-balance" action={<span className="gd-unit">EUR</span>}>
      <div className="gd-balance-number"><Counter value={tot} /></div>
      <div className="gd-balance-change">{delta !== null && <><span className="gd-delta" data-attention={delta > 0}>{delta > 0 ? <ArrowUpRight aria-hidden="true" /> : <ArrowDownRight aria-hidden="true" />}{Math.abs(delta).toFixed(0)}%</span><span>rispetto al periodo prima</span></>}</div>
      <div className="gd-balance-actions">
        <button type="button" className="gd-primary" onClick={() => edit({})}>Aggiungi <Plus aria-hidden="true" /></button>
        <button type="button" className="gd-secondary" onClick={() => go("statistiche")}>Statistiche <ArrowUpRight aria-hidden="true" /></button>
      </div>
      {top.length > 0 && <div className="gd-streams" aria-label="Categorie principali">{top.slice(0, 3).map(c => <div key={c.id} style={{ "--c": c.color } as CSSProperties}><span>{c.label}</span><strong>{eur(c.value)}</strong></div>)}</div>}
    </Panel>
    <div className="gd-summary">
      <Metric title="Oggi" icon={<Zap />} value={S.sum(todayItems)} detail={`${todayItems.length} movimenti`} tone="teal" />
      <Metric title="Ultimi 7 giorni" icon={<CalendarDays />} value={d7.reduce((s, x) => s + x.value, 0)} detail={`${eur(d7.reduce((s, x) => s + x.value, 0) / 7)} al giorno`} />
      <Metric title="Media al giorno" icon={<TrendingUp />} value={tot / Math.max(1, td)} detail={isCur && tot > 0 ? `previsione ${eur(tot / td * nd)}` : `su ${td} giorni`} />
      <Metric title="Saldo" icon={<Wallet />} value={inc ? inc - tot : 0} detail={inc ? `su ${eur(inc)} di entrate` : "nessuna entrata"} />
    </div>
    <Panel title="Ultimi 7 giorni" className="gd-command-chart"><BarChart items={d7} title="Spese degli ultimi sette giorni" /></Panel>
    <div className="gd-command-side">
      <Panel title="Budget" className="gd-capacity">
        {budget > 0 ? <>
          <div className="gd-capacity-track" role="meter" aria-label="Budget usato" aria-valuenow={tot} aria-valuemin={0} aria-valuemax={budget}>
            <span className="gd-fill" style={{ width: `${Math.min(100, Math.max(0, tot / budget * 100))}%`, background: tot > budget ? "var(--gd-coral)" : tot > budget * .8 ? "var(--gd-ochre)" : undefined }} />
          </div>
          <div className="gd-capacity-label"><span><strong>{eur(tot)}</strong> usati</span><span>{tot > budget ? `sforato di ${eur(tot - budget)}` : `restano ${eur(budget - tot)}`}</span></div>
        </> : <button type="button" className="gd-secondary sp-wide" onClick={() => go("gestione")}>Imposta un budget</button>}
      </Panel>
      <Panel title="In arrivo" subtitle="Prossime spese ricorrenti" className="gd-approvals">
        {upcoming.length ? upcoming.map(({ r, d }) => <div className="sp-line" key={r.id}><span>{r.note || catOf(cats, r.cat).n}<small>{dayName(d)}</small></span><b>{eur(r.amount)}</b></div>) : <p className="gd-empty">Nessuna ricorrente.</p>}
      </Panel>
    </div>
    <Movements items={mi} cats={cats} edit={edit} />
  </div>;
}

function Calendar({ month, edit }: { month: string; edit: (e: Edit) => void }) {
  const { data } = S.useStore();
  const start = S.pStart(month);
  const days = Array.from({ length: S.pDays(month) }, (_, i) => { const d = new Date(start); d.setDate(d.getDate() + i); return S.iso(d); });
  const [picked, setPicked] = useState(S.today());
  const perDay = new Map<string, number>();
  data.items.forEach(x => perDay.set(x.date, (perDay.get(x.date) ?? 0) + x.amount));
  const day = days.includes(picked) ? picked : days.includes(S.today()) ? S.today() : days[0];
  const list = data.items.filter(x => x.date === day).sort((a, b) => (b.ts ?? 0) - (a.ts ?? 0));
  return <div className="gd-analytics-grid">
    <Panel title={S.pLabel(month)}>
      <div className="sp-cal">
        {["L", "M", "M", "G", "V", "S", "D"].map((d, i) => <span key={i} className="sp-wd">{d}</span>)}
        {Array.from({ length: (start.getDay() + 6) % 7 }, (_, i) => <span key={"e" + i} />)}
        {days.map(k => { const v = perDay.get(k) ?? 0; return <button type="button" key={k} aria-pressed={k === day} data-today={k === S.today()} aria-label={`${dayName(k)}, ${eur(v)}`} onClick={() => setPicked(k)}>
          {+k.slice(8)}<small>{v ? (Math.abs(v) >= 1000 ? (v / 1000).toFixed(1) + "k" : Math.round(v)) : ""}</small></button>; })}
      </div>
    </Panel>
    <Panel title={dayName(day)} subtitle={list.length ? eur(S.sum(list)) : undefined}>
      <ItemRows items={list} cats={data.cats} edit={edit} empty="Nessuna spesa in questo giorno." />
      <button type="button" className="gd-primary sp-wide" onClick={() => edit({ date: day })}><Plus aria-hidden="true" />Aggiungi in questo giorno</button>
    </Panel>
  </div>;
}

function Stats({ month }: { month: string }) {
  const { data } = S.useStore();
  const months = Array.from({ length: 6 }, (_, i) => S.shiftMonth(month, i - 5));
  const spent = months.map(m => S.sum(data.items.filter(x => S.inP(x.date, m))));
  const earned = months.map(m => S.sum(data.inc.filter(x => S.inP(x.date, m))));
  const mi = data.items.filter(x => S.inP(x.date, month));
  const cats = byCat(mi, data.cats);
  const year = month.slice(0, 4);
  const yearBars = S.MESI.map((n, i) => ({ label: n[0].toUpperCase(), value: S.sum(data.items.filter(x => x.date.startsWith(`${year}-${S.pad(i + 1)}`))) }));
  const yearTot = yearBars.reduce((s, x) => s + x.value, 0), active = yearBars.filter(x => x.value > 0).length;
  const biggest = [...mi].sort((a, b) => b.amount - a.amount)[0];
  return <div className="gd-analytics">
    <div className="gd-metric-grid">
      <Metric title="Spese" icon={<CircleDollarSign />} value={spent[5]} detail={S.pLabel(month)} tone="teal" />
      <Metric title="Entrate" icon={<Wallet />} value={earned[5]} detail={S.pLabel(month)} />
      <Metric title={`Speso nel ${year}`} icon={<TrendingUp />} value={yearTot} detail={`${eur(active ? yearTot / active : 0)} al mese`} />
      <Metric title="Spesa più alta" icon={<ArrowUpRight />} value={biggest?.amount ?? 0} detail={biggest ? biggest.note || catOf(data.cats, biggest.cat).n : "nessuna"} />
    </div>
    <div className="gd-analytics-grid">
      <Panel title="Spese ed entrate" subtitle="Ultimi 6 periodi"><TrendChart labels={months.map(m => S.MESI[+m.slice(5) - 1].slice(0, 3))} a={spent} b={earned} names={["Spese", "Entrate"]} /></Panel>
      <Panel title="Categorie"><Donut parts={cats} /></Panel>
    </div>
    <Panel title={`Anno ${year}`} subtitle="Totale per mese"><BarChart items={yearBars} title={`Spese per mese ${year}`} /></Panel>
    {cats.some(c => c.budget > 0) && <Panel title="Budget per categoria">{cats.filter(c => c.budget > 0).map(c => <div key={c.id} className="sp-budget">
      <div className="sp-line"><span>{c.label}</span><b>{eur(c.value)} / {eur(c.budget)}</b></div>
      <div className="gd-capacity-track"><span className="gd-fill" style={{ width: `${Math.min(100, c.value / c.budget * 100)}%`, background: c.value > c.budget ? "var(--gd-coral)" : c.color }} /></div></div>)}</Panel>}
  </div>;
}

/* ---------- Gestione ---------- */
type F = React.FormEvent<HTMLFormElement>;
const values = (e: F) => { e.preventDefault(); return Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>; };
const Row = ({ title, sub, onDelete }: { title: ReactNode; sub?: ReactNode; onDelete: () => void }) => <div className="sp-line">
  <span>{title}{sub && <small>{sub}</small>}</span>
  <button type="button" className="gd-icon-button" aria-label="Elimina" onClick={e => { if (sure(e)) onDelete(); }}><Trash2 aria-hidden="true" /></button></div>;

function Manage({ say }: { say: (s: string) => void }) {
  const { data, sync, syncOn, email } = S.useStore();
  const { cats, rec, inc, goals, items } = data;
  const file = useRef<HTMLInputElement>(null);
  const setCat = (id: string, p: Partial<S.Cat>) => S.update({ cats: cats.map(c => c.id === id ? { ...c, ...p } : c) });
  const catOptions = cats.map(c => <option key={c.id} value={c.id}>{c.n}</option>);
  const csv = () => {
    const q = (s: unknown) => `"${String(s).replace(/"/g, '""')}"`;
    const rows = [...items].sort((a, b) => a.date.localeCompare(b.date) || (a.ts ?? 0) - (b.ts ?? 0)).map(x => { const c = catOf(cats, x.cat); return [x.date, String(x.amount).replace(".", ","), c.n, c.s.find(z => z.id === x.sub)?.n ?? "", x.note || ""].map(q).join(";"); });
    download(`spese-${S.today()}.csv`, "﻿" + ["Data;Importo;Categoria;Sottocategoria;Nota", ...rows].join("\r\n"), "text/csv;charset=utf-8");
  };
  // prima i pannelli in vista, gli altri a dissolvenza finita
  const [rest, setRest] = useState(false);
  useEffect(() => { const t = setTimeout(() => setRest(true), 260); return () => clearTimeout(t); }, []);
  return <div className="sp-manage">
    <Themes />
    <Panel title="Preferenze">
      <label className="sp-field">Budget del periodo (€)<input inputMode="decimal" defaultValue={data.budget || ""} key={data.budget} onBlur={e => { const v = S.num(e.target.value) || 0; if (v !== data.budget) S.update({ budget: v }); }} /></label>
      <label className="sp-field">Il mese inizia il giorno<input inputMode="numeric" defaultValue={S.startDay()} onBlur={e => S.setPref("spese.startday", String(Math.min(31, Math.max(1, parseInt(e.target.value) || 1))))} /></label>
      <label className="sp-field">Il tuo nome (per il benvenuto)<input defaultValue={S.ls("spese.name") ?? ""} onBlur={e => S.setPref("spese.name", e.target.value.trim())} /></label>
    </Panel>
    {rest && <>
    <Panel title="Categorie" subtitle="Nome, colore, budget">
      {cats.map(c => <div className="sp-catedit" key={c.id}>
        <input type="color" aria-label={`Colore ${c.n}`} value={c.c} onChange={e => setCat(c.id, { c: e.target.value })} />
        <input aria-label="Nome categoria" defaultValue={c.n} key={c.n} maxLength={24} onBlur={e => { const n = e.target.value.trim(); if (n && n !== c.n) setCat(c.id, { n }); }} />
        <input aria-label={`Budget ${c.n}`} inputMode="decimal" placeholder="Budget" defaultValue={c.b || ""} key={"b" + c.b} onBlur={e => { const b = S.num(e.target.value) || 0; if (b !== c.b) setCat(c.id, { b }); }} />
        {c.id !== "altro" ? <button type="button" className="gd-icon-button" aria-label={`Elimina ${c.n}`} onClick={e => { if (sure(e)) S.update({ cats: cats.filter(z => z.id !== c.id), items: items.map(x => x.cat === c.id ? { ...x, cat: "altro", sub: undefined } : x) }); }}><Trash2 aria-hidden="true" /></button> : <span />}
        <input className="sp-subs" aria-label={`Sottocategorie di ${c.n}`} placeholder="Sottocategorie, separate da virgola" defaultValue={c.s.map(z => z.n).join(", ")} key={"s" + c.s.map(z => z.n).join()} onBlur={e => { const names = e.target.value.split(",").map(n => n.trim().slice(0, 24)).filter(Boolean); if (names.join() !== c.s.map(z => z.n).join()) setCat(c.id, { s: names.map(n => c.s.find(z => z.n === n) ?? { id: S.uid(), n }) }); }} />
      </div>)}
      <button type="button" className="gd-secondary sp-wide" onClick={() => S.update({ cats: [...cats, { id: S.uid(), n: "Nuova categoria", c: S.COLORS[cats.length % S.COLORS.length], i: "tag", b: 0, s: [] }] })}><Plus aria-hidden="true" />Nuova categoria</button>
    </Panel>
    <Panel title="Spese ricorrenti">
      {rec.map(r => <Row key={r.id} title={r.note || catOf(cats, r.cat).n} sub={`${eur(r.amount)} · il ${r.day} di ogni mese`} onDelete={() => S.update({ rec: rec.filter(z => z.id !== r.id) })} />)}
      <form className="sp-form" onSubmit={e => { const f = e.currentTarget, v = values(e), amount = S.num(v.a), day = parseInt(v.day); if (!(amount > 0) || !(day >= 1 && day <= 31)) return say("Controlla importo e giorno"); S.update({ rec: [...rec, { id: S.uid(), amount, cat: v.cat, note: v.note.trim().slice(0, 40), day, start: v.start || S.today(), done: [] }] }); f.reset(); S.applyRec(); }}>
        <input name="a" inputMode="decimal" placeholder="Importo" aria-label="Importo" /><input name="day" inputMode="numeric" placeholder="Giorno del mese" aria-label="Giorno del mese" />
        <select name="cat" aria-label="Categoria">{catOptions}</select><input name="note" placeholder="Nota" aria-label="Nota" />
        <input name="start" type="date" aria-label="Dal" defaultValue={S.today()} /><button className="gd-primary">Aggiungi</button>
      </form>
    </Panel>
    <Panel title="Entrate">
      {[...inc].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 8).map(r => <Row key={r.id} title={r.note || "Entrata"} sub={`+${eur(r.amount)} · ${dayName(r.date)}`} onDelete={() => S.update({ inc: inc.filter(z => z.id !== r.id) })} />)}
      <form className="sp-form" onSubmit={e => { const f = e.currentTarget, v = values(e), amount = S.num(v.a); if (!(amount > 0)) return say("Scrivi un importo"); S.update({ inc: [...inc, { id: S.uid(), amount, note: v.note.trim().slice(0, 40), date: v.date || S.today() }] }); f.reset(); say("Entrata aggiunta"); }}>
        <input name="a" inputMode="decimal" placeholder="Importo" aria-label="Importo" /><input name="note" placeholder="Nota (es. Stipendio)" aria-label="Nota" />
        <input name="date" type="date" aria-label="Data" defaultValue={S.today()} /><button className="gd-primary">Aggiungi</button>
      </form>
    </Panel>
    <Panel title="Obiettivi di risparmio">
      {goals.map(g => { const saved = g.dep.reduce((s, d) => s + d.a, 0); return <div key={g.id} className="sp-budget">
        <Row title={g.n} sub={`${eur(saved)} su ${eur(g.target)}`} onDelete={() => S.update({ goals: goals.filter(z => z.id !== g.id) })} />
        <div className="gd-capacity-track"><span className="gd-fill" style={{ width: `${Math.min(100, saved / g.target * 100)}%` }} /></div>
        <form className="sp-form" onSubmit={e => { const f = e.currentTarget, a = S.num(values(e).a); if (!(a > 0)) return say("Scrivi un importo"); S.update({ goals: goals.map(z => z.id === g.id ? { ...z, dep: [...z.dep, { id: S.uid(), d: S.today(), a }] } : z) }); f.reset(); }}>
          <input name="a" inputMode="decimal" placeholder="Importo" aria-label={`Versa in ${g.n}`} /><button className="gd-secondary">Versa</button></form></div>; })}
      <form className="sp-form" onSubmit={e => { const f = e.currentTarget, v = values(e), target = S.num(v.t); if (!v.n.trim() || !(target > 0)) return say("Nome e traguardo"); S.update({ goals: [...goals, { id: S.uid(), n: v.n.trim().slice(0, 30), target, dep: [] }] }); f.reset(); }}>
        <input name="n" placeholder="Nome obiettivo" aria-label="Nome obiettivo" /><input name="t" inputMode="decimal" placeholder="Traguardo" aria-label="Traguardo" /><button className="gd-primary">Crea</button></form>
    </Panel>
    <Panel title="Sincronizzazione" subtitle={syncOn ? `Attiva: ${email ?? "account"}` : "Non attiva: i dati restano su questo dispositivo"}>
      {ARTIFACT ? <p className="gd-empty">Qui nell'artefatto la sincronizzazione non funziona. Usa Importa per caricare il tuo backup.</p> : syncOn ? <div className="sp-btns"><button type="button" className="gd-primary" onClick={() => S.sbSync()}>Sincronizza ora</button><button type="button" className="gd-secondary" onClick={S.sbLogout}>Esci</button></div>
        : <form className="sp-form sp-one" onSubmit={e => { const v = values(e); S.sbLogin(v.url, v.key.trim(), v.mail.trim(), v.pass); }}>
          <input name="url" placeholder="Project URL" defaultValue={S.sbConfig().url} autoCapitalize="off" /><input name="key" placeholder="Chiave publishable" defaultValue={S.sbConfig().key} autoCapitalize="off" />
          <input name="mail" type="email" placeholder="Email" autoComplete="username" /><input name="pass" type="password" placeholder="Password" autoComplete="current-password" /><button className="gd-primary">Accedi</button></form>}
      {sync.msg && <p className="gd-empty" role="status" style={sync.error ? { color: "var(--gd-coral)" } : undefined}>{sync.msg}</p>}
    </Panel>
    <Panel title="Backup ed esportazione">
      <div className="sp-btns">
        <button type="button" className="gd-secondary" onClick={() => download(`spese-backup-${S.today()}.json`, S.exportJson(), "application/json")}><Download aria-hidden="true" />Esporta backup</button>
        <button type="button" className="gd-secondary" onClick={() => file.current?.click()}><Upload aria-hidden="true" />Importa</button>
        <button type="button" className="gd-secondary" onClick={csv}><Download aria-hidden="true" />CSV</button>
        <button type="button" className="gd-secondary" onClick={() => { S.bakNow("manuale"); say("Copia creata"); }}>Copia ora</button>
      </div>
      <input ref={file} type="file" accept=".json,application/json" hidden onChange={async e => { const f = e.target.files?.[0]; if (!f) return; try { say(`${S.importJson(await f.text())} spese importate`); } catch { say("File non valido"); } e.target.value = ""; }} />
      {S.bakList().map(b => <div className="sp-line" key={b.t}><span>{new Date(b.t).toLocaleString("it-IT", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}<small>{b.n} spese · {b.tag}</small></span>
        <button type="button" className="gd-secondary" onClick={e => { if (sure(e)) { S.restore(b); say("Copia ripristinata"); } }}>Ripristina</button></div>)}
    </Panel>
    <Panel title="Blocco con codice" subtitle={S.ls("spese.pin") ? "Attivo" : "Non attivo"}>
      <form className="sp-form" onSubmit={async e => { const f = e.currentTarget, v = values(e); if (S.ls("spese.pin")) { if (await S.pinHash(v.a) !== S.ls("spese.pin")) return say("Codice errato"); S.setPref("spese.pin", ""); say("Blocco disattivato"); } else { if (!/^\d{4,6}$/.test(v.a)) return say("Il codice deve avere 4-6 cifre"); S.ls("spese.pinlen", String(v.a.length)); S.setPref("spese.pin", await S.pinHash(v.a)); say("Blocco attivato"); } f.reset(); }}>
        <input name="a" type="password" inputMode="numeric" placeholder="Codice 4-6 cifre" aria-label="Codice" /><button className="gd-secondary">{S.ls("spese.pin") ? "Disattiva" : "Attiva"}</button></form>
    </Panel>
    </>}
  </div>;
}

/* ---------- Aggiungi / modifica ---------- */
function ItemDialog({ start, month, close, say }: { start: Partial<S.Item>; month: string; close: () => void; say: (s: string) => void }) {
  const { data } = S.useStore();
  const { cats, items } = data;
  const last = S.ls("spese.lastcat");
  const [amt, setAmt] = useState(start.amount ? String(Math.abs(start.amount)).replace(".", ",") : "");
  const [ref, setRef] = useState((start.amount ?? 0) < 0);
  const [cat, setCat] = useState(start.cat ?? (cats.some(c => c.id === last) ? last! : cats[0].id));
  const [sub, setSub] = useState(start.sub ?? "");
  const [note, setNote] = useState(start.note ?? "");
  const [date, setDate] = useState(start.date ?? (month === S.periodOf(S.today()) ? S.today() : S.iso(S.pStart(month))));
  const c = catOf(cats, cat);
  return <Dialog title={start.id ? "Modifica" : "Nuova spesa"} close={close}>
    <form className="sp-item" onSubmit={e => {
      e.preventDefault(); const v = S.num(amt); if (!(v > 0)) return say("Scrivi un importo");
      const it: S.Item = { id: start.id ?? S.uid(), amount: ref ? -v : v, cat: c.id, note: note.trim(), date: date || S.today(), ts: start.ts ?? Date.now() };
      if (sub && c.s.some(z => z.id === sub)) it.sub = sub;
      S.update({ items: start.id ? items.map(x => x.id === it.id ? it : x) : [...items, it] });
      S.ls("spese.lastcat", c.id); close(); if (!start.id) coinBurst(); say(start.id ? "Salvata" : `Aggiunti ${eur(v)} · ${c.n}`);
    }}>
      <input className="sp-amount" autoFocus inputMode="decimal" placeholder="0,00" aria-label="Importo in euro" value={amt} onChange={e => setAmt(e.target.value.replace(/[^\d.,]/g, ""))} />
      <div className="sp-chips" role="group" aria-label="Categoria">{cats.map(z => <button type="button" key={z.id} aria-pressed={z.id === c.id} style={{ "--c": z.c } as CSSProperties} onClick={() => { setCat(z.id); setSub(""); }}>{S.EMOJI[z.i]} {z.n}</button>)}</div>
      {c.s.length > 0 && <select aria-label="Sottocategoria" value={sub} onChange={e => setSub(e.target.value)}><option value="">Nessuna sottocategoria</option>{c.s.map(z => <option key={z.id} value={z.id}>{z.n}</option>)}</select>}
      <input placeholder="Nota" aria-label="Nota" maxLength={60} value={note} onChange={e => setNote(e.target.value)} />
      <input type="date" aria-label="Data" value={date} onChange={e => setDate(e.target.value)} />
      <label className="sp-switch sp-refund">È un rimborso<input type="checkbox" role="switch" checked={ref} onChange={e => setRef(e.target.checked)} /></label>
      <div className="sp-btns"><button className="gd-primary">Salva</button>
        {start.id && <button type="button" className="gd-secondary" onClick={e => { if (sure(e)) { S.update({ items: items.filter(x => x.id !== start.id) }); close(); say("Eliminata"); } }}><Trash2 aria-hidden="true" />Elimina</button>}</div>
    </form>
  </Dialog>;
}

function LockScreen({ done }: { done: () => void }) {
  const [code, setCode] = useState(""), [bad, setBad] = useState(false);
  const len = +(S.ls("spese.pinlen") || 4);
  return <div className="sp-lock"><Lock aria-hidden="true" /><h2>Inserisci il codice</h2>
    <input autoFocus type="password" inputMode="numeric" aria-label="Codice" value={code} onChange={async e => { const v = e.target.value.replace(/\D/g, "").slice(0, len); setCode(v); setBad(false); if (v.length === len) { if (await S.pinHash(v) === S.ls("spese.pin")) done(); else { setBad(true); setCode(""); } } }} />
    {bad && <p role="alert">Codice errato</p>}</div>;
}

export default function App() {
  const { syncOn } = S.useStore();
  const [view, setView] = useState<View>(route);
  const [month, setMonth] = useState(() => S.periodOf(S.today()));
  const theme = S.ls("spese.theme") || "auto", skin = S.ls("spese.tema") || "sabbia", fx3d = on("spese.3d");
  const [dark, setDark] = useState(() => matchMedia("(prefers-color-scheme: dark)").matches);
  const [editing, setEditing] = useState<Edit>(null);
  const [msg, setMsg] = useState("");
  const [locked, setLocked] = useState(() => !!S.ls("spese.pin"));
  const content = useRef<HTMLDivElement>(null);
  const root = useRef<HTMLDivElement>(null);
  useParallax(root, `${view}${month}${locked}`, fx3d);
  const resolved = theme === "dark" || (theme === "auto" && dark) ? "dark" : "light";

  useEffect(() => {
    S.boot();
    const p = new URLSearchParams(location.search);
    if (p.get("add") || p.get("quick")) setEditing({});
    const media = matchMedia("(prefers-color-scheme: dark)"), upd = () => setDark(media.matches);
    const pop = () => setView(route());
    let hidden = 0;
    const vis = () => { if (document.hidden) hidden = Date.now(); else if (S.ls("spese.pin") && hidden && Date.now() - hidden > 30000) setLocked(true); };
    media.addEventListener("change", upd); addEventListener("popstate", pop); document.addEventListener("visibilitychange", vis);
    return () => { media.removeEventListener("change", upd); removeEventListener("popstate", pop); document.removeEventListener("visibilitychange", vis); };
  }, []);
  useEffect(() => { const bg = resolved === "dark" ? "#241f1d" : SKINS.find(k => k[0] === skin)?.[2] ?? "#ab8e76"; document.querySelector('meta[name="theme-color"]')?.setAttribute("content", bg); document.body.style.background = bg; }, [resolved, skin]);
  useEffect(() => { if (!msg) return; const t = setTimeout(() => setMsg(""), 2600); return () => clearTimeout(t); }, [msg]);

  useGSAP(() => {
    const layer = content.current;
    if (!layer || locked || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // Gestione ha pannelli molto alti: solo una dissolvenza, senza 3D
    if (view === "gestione") { gsap.fromTo(layer, { opacity: 0 }, { opacity: 1, duration: .22, clearProps: "opacity" }); return; }
    const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
    tl.from(layer.querySelectorAll("[data-gd-enter]"), { y: 36, opacity: 0, ...(fx3d && !matchMedia("(hover: none)").matches ? { rotationX: -38, transformPerspective: 900, transformOrigin: "50% 0%" } : {}), stagger: .045, duration: .5, clearProps: "transform,opacity" }, 0);
    const bars = layer.querySelectorAll(".gd-stack-bar");
    if (bars.length) tl.from(bars, { scaleY: 0, stagger: .03, duration: .46, clearProps: "transform" }, .15);
    layer.querySelectorAll<HTMLElement>("[data-gd-count]").forEach(el => {
      const target = Number(el.dataset.gdCount), f = fmt[el.dataset.format as CountFormat], c = { v: 0 };
      tl.to(c, { v: target, duration: .75, onUpdate: () => { el.textContent = f(c.v); } }, .1);
    });
  }, { scope: content, dependencies: [view, month, locked], revertOnUpdate: true });

  const select = (v: View) => { if (v !== view) history.pushState(null, "", "#" + v); setView(v); scrollTo(0, 0); };
  const name = S.ls("spese.name");
  const current = views.find(v => v.id === view)!;

  return <div className="gd-app" data-theme={resolved} ref={root} data-skin={skin} data-fx={fx3d ? "1" : "0"}>
    <div className="gd-background sp-bg" aria-hidden="true" />
    {on("spese.monete") && <div className="sp-depth" aria-hidden="true">{COINS.map(([x, y, s, d, b, t], i) => <i key={i} style={{ "--x": x, "--y": y, "--s": s, "--d": d, "--o": b, "--t": t } as CSSProperties}>€</i>)}</div>}
    {locked ? <LockScreen done={() => setLocked(false)} /> : <>
      <div className="gd-surround">
        <header className="gd-top sp-top">
          <div className="gd-brand"><span className="gd-logo" aria-hidden="true">€</span><div><strong>Spese</strong><small>{name ? `Ciao, ${name}` : syncOn ? "Sincronizzate" : "Su questo dispositivo"}</small></div></div>
          <div className="gd-top-actions">
            <button type="button" className="gd-icon-button" aria-label="Cambia tema" onClick={() => S.setPref("spese.theme", resolved === "dark" ? "light" : "dark")}>{resolved === "dark" ? <Sun aria-hidden="true" /> : <Moon aria-hidden="true" />}</button>
            <button type="button" className="gd-icon-button sp-add" aria-label="Aggiungi spesa" onClick={() => setEditing({})}><Plus aria-hidden="true" /></button>
          </div>
        </header>
        <div className="gd-stage-wrap">
          <Dock views={views} active={view} side select={select} />
          <main className="gd-stage"><div className="gd-stage-scroll">
            <header className="gd-view-head">
              <h1>{current.label}</h1>
              {view !== "gestione" && <div className="gd-period" role="group" aria-label="Periodo">
                <button type="button" aria-label="Periodo precedente" onClick={() => setMonth(S.shiftMonth(month, -1))}><ChevronLeft size={16} /></button>
                <button type="button" onClick={() => setMonth(S.periodOf(S.today()))}>{S.pLabel(month)}</button>
                <button type="button" aria-label="Periodo successivo" onClick={() => setMonth(S.shiftMonth(month, 1))}><ChevronRight size={16} /></button>
              </div>}
            </header>
            <div className="gd-content" ref={content} key={view}>
              {view === "home" && <Home month={month} go={select} edit={setEditing} />}
              {view === "calendario" && <Calendar month={month} edit={setEditing} />}
              {view === "statistiche" && <Stats month={month} />}
              {view === "gestione" && <Manage say={setMsg} />}
            </div>
          </div></main>
          <Dock views={views} active={view} select={select} />
        </div>
        {!ARTIFACT && <footer className="gd-footer"><a href="https://unsplash.com/photos/e0oJLc5FYsg" target="_blank" rel="noreferrer">Foto di GoodLifeConstruction</a></footer>}
      </div>
      {editing && <ItemDialog key={editing.id ?? "new"} start={editing} month={month} close={() => setEditing(null)} say={setMsg} />}
    </>}
    <div className="sp-toast" role="status" data-on={!!msg}>{msg}</div>
  </div>;
}
