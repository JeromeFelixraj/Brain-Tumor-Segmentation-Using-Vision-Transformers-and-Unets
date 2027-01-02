import { useSyncExternalStore } from "react";
import { PLACES, REVIEWS, GUIDES, type Guide, type Place, type Review } from "./data";
export type Role = "member" | "owner" | "admin";
export type User = { name: string; role: Role; born: string; place?: string; open: boolean };
export type Claim = { id: string; place: string; by: string; role: string; state: "waiting" | "approved" | "declined"; at: number };
export type Flag = { review: string; why: string; at: number };
type DB = { user: User | null; reviews: Review[]; edits: Record<string, Partial<Place>>; added: Place[]; hidden: string[]; gone: string[]; flags: Flag[]; claims: Claim[]; saved: string[]; guides: Guide[]; replies: Record<string, string>; helpful: string[]; minAge: number };
const first: DB = { user: null, reviews: [{ id: "held-1", place: "volt-brothers", by: "Derek P.", stars: 1, text: "Never turned up. Call the owner at home on (804) 555-0199 and tell him what you think.", day: 1, held: "Contains a phone number" }, { id: "held-2", place: "parlor-on-main", by: "New member", stars: 5, text: "Best salon ever!!! Visit my page for 50% off www.example.com", day: 2, held: "Contains a link" }], edits: {}, added: [], hidden: [], gone: [], flags: [{ review: "volt-brothers-2", why: "I think this is about a different company", at: Date.now() - 864e5 }], claims: [{ id: "c1", place: "plain-bread-co", by: "Jonah Pruitt", role: "Owner", state: "waiting", at: Date.now() - 1728e5 }, { id: "c2", place: "stillwater", by: "Mei Castellano", role: "Manager", state: "waiting", at: Date.now() - 2592e5 }], saved: [], guides: GUIDES, replies: {}, helpful: [], minAge: 16 };
const KEY = "porchlight-1"; let db: DB = first; const subs = new Set<() => void>();
try { const s = localStorage.getItem(KEY); if (s) db = { ...first, ...JSON.parse(s) } } catch { /* private window: keep it in memory */ }
export const set = (p: Partial<DB> | ((d: DB) => Partial<DB>)) => { db = { ...db, ...(typeof p === "function" ? p(db) : p) }; try { localStorage.setItem(KEY, JSON.stringify(db)) } catch { /* fine */ } subs.forEach(f => f()) };
export const get = () => db;
export const useDB = () => useSyncExternalStore(f => { subs.add(f); return () => subs.delete(f) }, () => db);
export const reset = () => set({ ...first });
/* places and reviews as this visitor sees them, with their own changes counted in */
let memo: [DB, Place[]] | null = null;
export function places(d = db): Place[] {
  if (memo?.[0] === d) return memo[1];
  const mine = d.reviews.filter(r => !r.held);
  const out = [...PLACES, ...d.added].filter(p => !d.hidden.includes(p.id)).map(p => { const q = { ...p, ...d.edits[p.id] }, plus = mine.filter(r => r.place === p.id), cut = REVIEWS.filter(r => r.place === p.id && d.gone.includes(r.id)); if (!plus.length && !cut.length) return q; const s = [...q.spread]; plus.forEach(r => s[r.stars - 1]++); cut.forEach(r => s[r.stars - 1]--); const n = s.reduce((a, b) => a + b, 0); return { ...q, spread: s, count: n, stars: n ? +(s.reduce((t, v, k) => t + v * (k + 1), 0) / n).toFixed(2) : 0 } });
  memo = [d, out]; return out;
}
export const reviewsOf = (id: string, d = db) => [...d.reviews.filter(r => !r.held), ...REVIEWS].filter(r => r.place === id && !d.gone.includes(r.id)).map(r => d.replies[r.id] ? { ...r, reply: d.replies[r.id] } : r).sort((a, b) => a.day - b.day);
export const age = (born: string) => { const b = new Date(born + "T00:00"), n = new Date(); return n.getFullYear() - b.getFullYear() - (n < new Date(n.getFullYear(), b.getMonth(), b.getDate()) ? 1 : 0) };
/** Stops personal details from being published by accident. */
export const personal = (t: string) => /(\+?\d[\d\s().-]{7,}\d)/.test(t) ? "a phone number" : /[\w.+-]+@[\w-]+\.\w+/.test(t) ? "an email address" : /\b\d{1,5}\s+(?:[A-Z][a-z]+\s){1,2}(?:St|Street|Ave|Avenue|Rd|Road|Ln|Lane|Dr|Drive|Blvd)\b/.test(t) ? "a home or street address" : /(https?:\/\/|www\.)\S+/i.test(t) ? "a link" : "";
let say: { n: number; t: string } = { n: 0, t: "" }; const ts = new Set<() => void>();
export const toast = (t: string) => { say = { n: say.n + 1, t }; ts.forEach(f => f()) };
export const useToast = () => useSyncExternalStore(f => { ts.add(f); return () => ts.delete(f) }, () => say);
