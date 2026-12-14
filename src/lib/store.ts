// Stesse chiavi localStorage, stesso formato e stessa sincronizzazione Supabase dell'app precedente.
import { useSyncExternalStore } from "react";

export type Item = { id: string; amount: number; cat: string; sub?: string; note: string; date: string; ts?: number };
export type Cat = { id: string; n: string; c: string; i: string; b: number; s: { id: string; n: string }[] };
export type Rec = { id: string; amount: number; cat: string; sub?: string; note: string; day: number; start: string; done: string[] };
export type Inc = { id: string; amount: number; note: string; date: string };
export type Goal = { id: string; n: string; target: number; dep: { id: string; d: string; a: number }[] };

export const DEF: Cat[] = [
  ["spesa", "Spesa", "#30d158"], ["cibo", "Ristoranti", "#ff9f0a"], ["trasp", "Trasporti", "#0a84ff"], ["casa", "Casa", "#5e5ce6"],
  ["svago", "Svago", "#ff375f"], ["abb", "Abbonamenti", "#40c8e0"], ["gym", "Palestra", "#ff6b35"], ["shop", "Shopping", "#ffcc00"],
  ["salute", "Salute", "#ff453a"], ["altro", "Altro", "#8e8e93"],
].map(([id, n, c]) => ({ id, n, c, i: id } as Cat));
export const COLORS = ["#ff453a", "#ff6b35", "#ff9f0a", "#ffcc00", "#30d158", "#00c7be", "#40c8e0", "#0a84ff", "#5e5ce6", "#bf5af2", "#ff375f", "#8e8e93"];
const ICONS = ["spesa","cibo","coffee","beer","trasp","car","bike","plane","casa","bolt","svago","film","music","abb","phone","gym","shop","shirt","salute","heart","paw","gift","book","cap","tag","wallet","star","altro"];
export const EMOJI: Record<string, string> = { spesa:"🛒",cibo:"🍝",coffee:"☕",beer:"🍺",trasp:"🚆",car:"🚗",bike:"🚲",plane:"✈️",casa:"🏠",bolt:"⚡",svago:"🎮",film:"🎬",music:"🎵",abb:"📺",phone:"📱",gym:"🏋️",shop:"🛍️",shirt:"👕",salute:"💊",heart:"❤️",paw:"🐾",gift:"🎁",book:"📚",cap:"🎓",tag:"🏷️",wallet:"👛",star:"⭐",altro:"•" };
export const MESI = ["gennaio","febbraio","marzo","aprile","maggio","giugno","luglio","agosto","settembre","ottobre","novembre","dicembre"];

export function ls(k: string, v?: string): string | null {
  try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch { /* memoria non disponibile */ }
  return null;
}
const json = (k: string): any => { try { return JSON.parse(ls(k)!); } catch { return null; } };
export const pad = (n: number) => String(n).padStart(2, "0");
export const iso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const ym = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
export const today = () => iso(new Date());
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
export const sum = (a: { amount: number }[]) => a.reduce((s, x) => s + x.amount, 0);
export const num = (s: string) => Math.round(parseFloat(String(s).replace(",", ".")) * 100) / 100;

const valid = (x: any) => x && typeof x.amount === "number" && x.amount !== 0 && isFinite(x.amount) && /^\d{4}-\d{2}-\d{2}$/.test(x.date);
const recOk = (r: any) => !!(r && r.id && r.amount > 0 && r.day >= 1 && r.day <= 31 && /^\d{4}-\d{2}-\d{2}$/.test(r.start || ""));
const incOk = (r: any) => !!(r && r.id && r.amount > 0 && /^\d{4}-\d{2}-\d{2}$/.test(r.date || ""));
const goalOk = (r: any) => !!(r && r.id && r.n && r.target > 0 && Array.isArray(r.dep));
const cleanCat = (c: any): Cat => ({ id: String(c.id), n: String(c.n).trim().slice(0, 24) || "Categoria", c: /^#[0-9a-f]{6}$/i.test(c.c) ? c.c.toLowerCase() : "#8e8e93", i: ICONS.includes(c.i) ? c.i : "tag", b: +c.b > 0 ? Math.round(c.b * 100) / 100 : 0, s: Array.isArray(c.s) ? c.s.filter((z: any) => z && z.id && z.n).map((z: any) => ({ id: String(z.id), n: String(z.n).trim().slice(0, 24) })) : [] });
const fixCats = (raw: any): Cat[] => {
  const c = (Array.isArray(raw) && raw.length ? raw : DEF).filter((z: any) => z && z.id && z.n).map(cleanCat);
  if (!c.some((z: Cat) => z.id === "altro")) c.push(cleanCat(DEF[9]));
  return c;
};

export type Data = { items: Item[]; cats: Cat[]; budget: number; rec: Rec[]; inc: Inc[]; goals: Goal[] };
const read = (): Data => ({
  items: (json("spese.v1") || []).filter(valid), cats: fixCats(json("spese.cats")), budget: +(ls("spese.budget") || 0),
  rec: (json("spese.rec") || []).filter(recOk), inc: (json("spese.inc") || []).filter(incOk), goals: (json("spese.goals") || []).filter(goalOk),
});

let data = read();
let sync = { msg: "", error: false };
let version = 0;
const subs = new Set<() => void>();
const emit = () => { version++; subs.forEach(f => f()); };
export function useStore() {
  useSyncExternalStore(f => { subs.add(f); return () => subs.delete(f); }, () => version);
  return { data, sync, syncOn: sbOn(), email: sbs?.user?.email as string | undefined };
}
export const getData = () => data;

function persist() {
  ls("spese.v1", JSON.stringify(data.items)); ls("spese.cats", JSON.stringify(data.cats)); ls("spese.budget", String(data.budget));
  ls("spese.rec", JSON.stringify(data.rec)); ls("spese.inc", JSON.stringify(data.inc)); ls("spese.goals", JSON.stringify(data.goals));
}
export function update(patch: Partial<Data>) { data = { ...data, ...patch }; persist(); emit(); syncDirty(); }
export const setPref = (k: string, v: string) => { ls(k, v); emit(); };

/* ---------- periodi ---------- */
export const startDay = () => Math.min(31, Math.max(1, parseInt(ls("spese.startday")!) || 1));
export const shiftMonth = (m: string, k: number) => { const [y, mo] = m.split("-").map(Number); return ym(new Date(y, mo - 1 + k, 1)); };
export const pStart = (m: string) => { const [y, mo] = m.split("-").map(Number); return new Date(y, mo - 1, Math.min(startDay(), new Date(y, mo, 0).getDate())); };
export const pDays = (m: string) => Math.round((+pStart(shiftMonth(m, 1)) - +pStart(m)) / 864e5);
export const inP = (d: string, m: string) => d >= iso(pStart(m)) && d < iso(pStart(shiftMonth(m, 1)));
export const periodOf = (d: string) => { const m = d.slice(0, 7); return d < iso(pStart(m)) ? shiftMonth(m, -1) : m; };
export const pLabel = (m: string) => {
  if (startDay() === 1) { const [y, mo] = m.split("-").map(Number); return `${MESI[mo - 1]} ${y}`; }
  const a = pStart(m), b = pStart(shiftMonth(m, 1)); b.setDate(b.getDate() - 1);
  const f = (d: Date) => `${d.getDate()} ${MESI[d.getMonth()].slice(0, 3)}`; return `${f(a)} – ${f(b)}`;
};

/* ---------- ricorrenti ---------- */
export function applyRec() {
  const t = today(), tm = t.slice(0, 7); let ch = false;
  const items = [...data.items];
  const rec = data.rec.map(r => ({ ...r, done: [...(r.done || [])] }));
  rec.forEach(r => {
    for (let m = r.start.slice(0, 7), g = 0; m <= tm && g < 600; m = shiftMonth(m, 1), g++) {
      const [y, mo] = m.split("-").map(Number), dt = m + "-" + pad(Math.min(r.day, new Date(y, mo, 0).getDate()));
      if (dt < r.start || r.done.includes(m)) continue;
      if (dt > t) break;
      const id = "r" + r.id + "_" + m;
      if (!items.some(x => x.id === id)) {
        const cat = data.cats.find(c => c.id === r.cat) ?? data.cats.find(c => c.id === "altro")!;
        const it: Item = { id, amount: r.amount, cat: cat.id, note: r.note || "", date: dt, ts: Date.now() };
        if (r.sub && cat.s.some(z => z.id === r.sub)) it.sub = r.sub;
        items.push(it);
      }
      r.done.push(m); ch = true;
    }
  });
  if (ch) update({ items, rec });
}

/* ---------- copie di sicurezza ---------- */
export type Backup = { t: number; n: number; tag: string; d: string };
export const bakList = (): Backup[] => json("spese.bak") || [];
export function bakNow(tag: string) {
  if (!data.items.length && !data.rec.length) return;
  const l = bakList(); l.unshift({ t: Date.now(), n: data.items.length, tag, d: JSON.stringify(data) });
  ls("spese.bak", JSON.stringify(l.slice(0, 5))); emit();
}
export function restore(b: Backup) {
  bakNow("prima del ripristino");
  const d = JSON.parse(b.d);
  update({ items: (d.items || []).filter(valid), cats: fixCats(d.cats), budget: +d.budget || 0, rec: (d.rec || []).filter(recOk), inc: (d.inc || []).filter(incOk), goals: (d.goals || []).filter(goalOk) });
}
export const exportJson = () => JSON.stringify({ app: "spese", v: 4, ...data }, null, 1);
export function importJson(text: string): number {
  const d = JSON.parse(text), arr = (Array.isArray(d) ? d : d.items || []).filter(valid);
  const next: Data = { ...data, items: [...data.items], cats: [...data.cats] };
  if (!Array.isArray(d) && Array.isArray(d.cats)) d.cats.filter((c: any) => c && c.id && c.n && !next.cats.some(z => z.id === c.id)).forEach((c: any) => next.cats.push(cleanCat(c)));
  const ids = new Set(next.items.map(x => x.id)); let n = 0;
  arr.forEach((x: any) => {
    const r: Item = { id: String(x.id || uid()), amount: Math.round(x.amount * 100) / 100, cat: next.cats.some(c => c.id === x.cat) ? x.cat : "altro", note: String(x.note || "").slice(0, 60), date: x.date, ts: +x.ts || Date.now() };
    if (typeof x.sub === "string") r.sub = x.sub;
    if (!ids.has(r.id)) { next.items.push(r); ids.add(r.id); n++; }
  });
  if (!Array.isArray(d)) {
    const add = <T extends { id: string }>(cur: T[], more: any, ok: (r: any) => boolean) => [...cur, ...(more || []).filter(ok).filter((r: T) => !cur.some(z => z.id === r.id))] as T[];
    next.rec = add(next.rec, d.rec, recOk); next.inc = add(next.inc, d.inc, incOk); next.goals = add(next.goals, d.goals, goalOk);
    if (d.budget > 0 && !next.budget) next.budget = +d.budget;
  }
  bakNow("prima dell'importazione"); update(next); return n;
}

/* ---------- sincronizzazione Supabase ---------- */
const SBK = "spese.sb", SBS = "spese.sbsess", SBB = "spese.sbbase";
let sbc: { url: string; key: string } = json(SBK) || { url: "", key: "" };
let sbs: any = json(SBS), sbBusy = false, sbAgain = false, sbT: ReturnType<typeof setTimeout>;
export const sbConfig = () => sbc;
const sbOn = () => !!(sbc.url && sbc.key && sbs && sbs.user && sbs.access_token);
const sbBase = () => sbc.url.replace(/\/+$/, "");
const sbSt = (msg: string, error = false) => { sync = { msg, error }; emit(); };
function syncDirty() { if (!sbOn()) return; clearTimeout(sbT); sbT = setTimeout(sbSync, 1500); }
function sbSession(d: any) { sbs = { access_token: d.access_token, refresh_token: d.refresh_token, expires_at: d.expires_at || Math.floor(Date.now() / 1000) + (d.expires_in || 3600), user: d.user || (sbs && sbs.user) }; ls(SBS, JSON.stringify(sbs)); }
async function sbRefresh(force = false) {
  if (!sbs) throw new Error("Sessione assente");
  if (!force && sbs.expires_at * 1000 - Date.now() > 60000) return;
  const r = await fetch(sbBase() + "/auth/v1/token?grant_type=refresh_token", { method: "POST", headers: { apikey: sbc.key, "Content-Type": "application/json" }, body: JSON.stringify({ refresh_token: sbs.refresh_token }) });
  if (!r.ok) { sbs = null; ls(SBS, ""); emit(); throw new Error("Sessione scaduta: accedi di nuovo"); }
  sbSession(await r.json());
}
async function sbReq(path: string, o: RequestInit = {}) {
  await sbRefresh();
  return fetch(sbBase() + path, { ...o, headers: { apikey: sbc.key, Authorization: "Bearer " + sbs.access_token, "Content-Type": "application/json", ...(o.headers || {}) } });
}
const cj = (v: any) => JSON.stringify(v, (_k, x) => x && typeof x === "object" && !Array.isArray(x) ? Object.keys(x).sort().reduce((o: any, i) => (o[i] = x[i], o), {}) : x);
type Snap = { items: Record<string, string>; cats: any; budget: any; rec: any; inc: any; goals: any };
const sbSnap = (): Snap => ({ items: Object.fromEntries(data.items.map(x => [String(x.id), cj(x)])), cats: cj(data.cats), budget: String(data.budget), rec: cj(data.rec), inc: cj(data.inc), goals: cj(data.goals) });
const sbRem = (rd: any): Snap => {
  const R: Snap = { items: {}, cats: null, budget: null, rec: null, inc: null, goals: null };
  if (rd) { (rd.items || []).filter(valid).forEach((x: any) => { R.items[String(x.id)] = cj(x); }); if (Array.isArray(rd.cats) && rd.cats.length) R.cats = cj(rd.cats); if (rd.budget != null) R.budget = String(rd.budget); if (Array.isArray(rd.rec)) R.rec = cj(rd.rec); if (Array.isArray(rd.inc)) R.inc = cj(rd.inc); if (Array.isArray(rd.goals)) R.goals = cj(rd.goals); }
  return R;
};
const sbPick = (l: any, r: any, b: any) => (r == null || r === l) ? l : b === l ? r : l;
function sbMerge(L: any, rd: any, B: any) {
  const R: any = sbRem(rd);
  const out: string[] = [], ids = new Set([...Object.keys(L.items), ...Object.keys(R.items)]);
  ids.forEach(id => {
    const l = L.items[id], r = R.items[id], b = B.items[id]; let v;
    if (l !== undefined && r !== undefined) v = l === r ? l : (b === l ? r : l);
    else if (l !== undefined) v = (b === undefined || l !== b) ? l : undefined;
    else v = (b === undefined || r !== b) ? r : undefined;
    if (v !== undefined) out.push(v);
  });
  let cats = sbPick(L.cats, R.cats, B.cats), budget = sbPick(L.budget, R.budget, B.budget);
  if (B.cats == null && R.cats != null && R.cats !== L.cats) {
    const lc = JSON.parse(L.cats), rc = JSON.parse(R.cats);
    if (L.cats === cj(DEF.map(cleanCat))) cats = R.cats;
    else {
      const m = new Map<string, any>(rc.map((c: any) => [c.id, { ...c, s: [...(c.s || [])] }]));
      lc.forEach((c: any) => { const o = m.get(c.id); if (!o) m.set(c.id, c); else { const have = new Set(o.s.map((z: any) => z.id)); (c.s || []).forEach((z: any) => { if (!have.has(z.id)) o.s.push(z); }); } });
      cats = cj([...m.values()]);
    }
  }
  if (B.budget == null && R.budget != null && +L.budget === 0) budget = R.budget;
  let rec = sbPick(L.rec, R.rec, B.rec);
  if (B.rec == null && R.rec != null && R.rec !== L.rec) {
    const lr = JSON.parse(L.rec || "[]"), rr = JSON.parse(R.rec), mm = new Map<string, any>(rr.map((r: any) => [r.id, { ...r, done: [...(r.done || [])] }]));
    lr.forEach((r: any) => { const o = mm.get(r.id); if (!o) mm.set(r.id, r); else o.done = [...new Set([...o.done, ...(r.done || [])])]; });
    rec = cj([...mm.values()]);
  }
  const uni = (k: "inc" | "goals") => {
    let v = sbPick(L[k], R[k], B[k]);
    if (B[k] == null && R[k] != null && R[k] !== L[k]) { const mm = new Map<string, any>(JSON.parse(R[k]).map((r: any) => [r.id, r])); JSON.parse(L[k] || "[]").forEach((r: any) => { if (!mm.has(r.id)) mm.set(r.id, r); }); v = cj([...mm.values()]); }
    return v;
  };
  return { items: out, cats, budget, rec, inc: uni("inc"), goals: uni("goals") };
}
function sbApply(m: any) {
  const before = JSON.stringify(sbSnap());
  const next: Data = { ...data, items: m.items.map((z: string) => JSON.parse(z)).filter(valid), budget: +m.budget || 0 };
  try { next.cats = fixCats(JSON.parse(m.cats)); } catch { /* tengo le locali */ }
  try { next.rec = JSON.parse(m.rec || "[]").filter(recOk); } catch { /* idem */ }
  try { next.inc = JSON.parse(m.inc || "[]").filter(incOk); } catch { /* idem */ }
  try { next.goals = JSON.parse(m.goals || "[]").filter(goalOk); } catch { /* idem */ }
  data = next; persist();
  if (JSON.stringify(sbSnap()) !== before) emit();
}
export async function sbSync() {
  if (!sbOn()) return; if (sbBusy) { sbAgain = true; return; } sbBusy = true; clearTimeout(sbT);
  try {
    sbSt("Sincronizzo…"); let ok = false;
    for (let n = 0; n < 4 && !ok; n++) {
      const r = await sbReq("/rest/v1/spese_sync?select=data,updated_at&user_id=eq." + sbs.user.id);
      if (r.status === 401) { await sbRefresh(true); continue; }
      if (!r.ok) throw new Error(r.status === 404 ? "Tabella non trovata: esegui lo script SQL" : r.status === 403 ? "Permessi mancanti: riesegui lo script SQL" : "Errore " + r.status);
      const row = (await r.json())[0] || null, rd = row && row.data && row.data.items ? row.data : null;
      const empty = { items: {}, cats: null, budget: null };
      const B = json(SBB) || empty, L = sbSnap(), m = sbMerge(L, rd, rd ? B : empty);
      const kept = new Set(m.items.map(z => String(JSON.parse(z).id))), mine = Object.keys(L.items), lost = mine.filter(id => !kept.has(id));
      if (lost.length >= 3 && lost.length > mine.length / 2) { bakNow("prima della sincronizzazione"); m.items.push(...lost.map(id => L.items[id])); }
      sbApply(m);
      const S = sbSnap(), RR = sbRem(rd), same = !!rd && cj(S) === cj(RR);
      if (same) { ls(SBB, JSON.stringify(S)); ok = true; break; }
      const body = { items: data.items, cats: data.cats, budget: data.budget, rec: data.rec, inc: data.inc, goals: data.goals }, now = new Date().toISOString();
      const w = row
        ? await sbReq("/rest/v1/spese_sync?user_id=eq." + sbs.user.id + "&updated_at=eq." + encodeURIComponent(row.updated_at), { method: "PATCH", headers: { Prefer: "return=representation" }, body: JSON.stringify({ data: body, updated_at: now }) })
        : await sbReq("/rest/v1/spese_sync", { method: "POST", headers: { Prefer: "return=representation" }, body: JSON.stringify({ user_id: sbs.user.id, data: body, updated_at: now }) });
      if (w.ok) { const j = await w.json(); if (Array.isArray(j) ? j.length : true) { ls(SBB, JSON.stringify(S)); ok = true; } }
      else if (w.status !== 409) throw new Error("Errore " + w.status);
    }
    if (!ok) throw new Error("Conflitto: riprova");
    const t = new Date(); sbSt("Sincronizzato alle " + pad(t.getHours()) + ":" + pad(t.getMinutes()));
  } catch (e: any) { sbSt(e?.message === "Failed to fetch" ? "Offline: riproverò appena possibile" : e?.message || "Errore di sincronizzazione", true); }
  sbBusy = false; if (sbAgain) { sbAgain = false; syncDirty(); }
}
export async function sbLogin(rawUrl: string, key: string, email: string, password: string) {
  let url = rawUrl.trim(); try { url = new URL(/^https?:\/\//.test(url) ? url : "https://" + url).origin; } catch { url = ""; }
  if (!/^https:\/\/.+/.test(url) || !key || !email || password.length < 6) { sbSt("Compila URL, chiave, email e password (min. 6)", true); return; }
  sbc = { url, key }; ls(SBK, JSON.stringify(sbc)); sbSt("Accedo…");
  try {
    const r = await fetch(url + "/auth/v1/token?grant_type=password", { method: "POST", headers: { apikey: key, "Content-Type": "application/json" }, body: JSON.stringify({ email, password }) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(d.msg || d.error_description || d.message || "Errore " + r.status);
    sbSession(d); ls(SBB, ""); emit(); sbSync();
  } catch (e: any) { sbSt(e.message === "Failed to fetch" ? "Impossibile raggiungere Supabase: controlla l'URL" : e.message, true); }
}
export function sbLogout() { sbs = null; ls(SBS, ""); ls(SBB, ""); sbSt("Disconnesso: i dati restano su questo dispositivo"); }

/* ---------- PIN ---------- */
export async function pinHash(p: string) {
  try { const h = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("spese|" + p)); return [...new Uint8Array(h)].map(x => x.toString(16).padStart(2, "0")).join(""); }
  catch { let h = 5381; for (const c of "spese|" + p) h = (h * 33 ^ c.charCodeAt(0)) >>> 0; return "f" + h; }
}

addEventListener("online", () => sbSync());
setInterval(() => { if (!document.hidden) sbSync(); }, 60000);
document.addEventListener("visibilitychange", () => { if (!document.hidden) { applyRec(); sbSync(); } });
addEventListener("storage", e => { if (e.key?.startsWith("spese.")) { data = read(); emit(); } });
export function boot() { applyRec(); const l = bakList(); if (!l.length || Date.now() - l[0].t > 20 * 36e5) bakNow("automatico"); sbSync(); }
