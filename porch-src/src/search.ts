import { PLACES, SUBS, GROUPS, HOODS, type Place } from "./data";
/** One search, used by the website, the public API and, later, the phone apps. */
export type Query = { q?: string; group?: string; sub?: string; hood?: string; min?: number; price?: number[]; features?: string[]; at?: { day: number; half: number }; claimed?: boolean; near?: [number, number]; sort?: string };
const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f’']/g, "");
const WORDS: Record<string, string> = { bread: "bakery", cake: "bakery", cakes: "bakery", food: "restaurant", lunch: "restaurant", eat: "restaurant", leak: "plumber", leaking: "plumber", toilet: "plumber", tap: "plumber", faucet: "plumber", wiring: "electrician", lights: "electrician", socket: "electrician", haircut: "hair", barber: "hair", teeth: "dentist", tooth: "dentist", cat: "vet", dog: "vet", puppy: "vet", kitten: "vet", mechanic: "car repair", brakes: "car repair", tires: "car repair", bicycle: "bike", taxes: "accountant", accounting: "accountant", attorney: "lawyer", legal: "lawyer", math: "maths", lawn: "gardener", yard: "gardener", landscaping: "gardener", shelves: "carpenter", deck: "carpenter", cafe: "coffee", espresso: "coffee" };
export const sub = (id: string) => SUBS.find(s => s.id === id)!;
export const isOpen = (p: Pick<Place, "open" | "close" | "days">, at: { day: number; half: number }) => p.days[at.day] === "1" && at.half >= p.open && at.half < p.close;
export const km = (a: [number, number], b: [number, number]) => { const r = Math.PI / 180, x = (b[1] - a[1]) * r * Math.cos((a[0] + b[0]) / 2 * r), y = (b[0] - a[0]) * r; return Math.hypot(x, y) * 6371 };
const near1 = (a: string, b: string) => { if (Math.abs(a.length - b.length) > 1 || a.length < 4) return false; let i = 0, j = 0, d = 0; while (i < a.length && j < b.length) { if (a[i] === b[j]) { i++; j++; continue } if (++d > 1) return false; if (a[i + 1] === b[j] && a[i] === b[j + 1]) { i += 2; j += 2; continue } if (a.length > b.length) i++; else if (a.length < b.length) j++; else { i++; j++ } } return d + (a.length - i) + (b.length - j) <= 1 };
const STOP = new Set(["a", "an", "the", "in", "near", "me", "for", "and", "my", "someone", "to", "need", "find", "good", "best", "fix", "with", "shop"]);
export function search(all: Place[], o: Query): Place[] {
  const words = norm(o.q ?? "").split(/[^a-z0-9]+/).filter(w => w && !STOP.has(w));
  const scored: [Place, number][] = [];
  for (const p of all) {
    const s = sub(p.sub);
    if (o.sub && p.sub !== o.sub || o.group && s.group !== o.group || o.hood && p.hood !== o.hood || o.min && p.stars < o.min || o.price?.length && !o.price.includes(p.price) || o.claimed && !p.claimed) continue;
    if (o.features?.some(f => !p.features.includes(f)) || o.at && !isOpen(p, o.at)) continue;
    let score = 0, ok = true;
    if (words.length) {
      const f: [string, number][] = [[norm(p.name), 6], [norm(s.name + " " + s.one), 5], [norm(p.services.join(" ")), 3], [norm(p.hood), 3], [norm(GROUPS.find(g => g.id === s.group)!.name), 1], [norm(p.line), 1]];
      for (const w of words) { let best = 0; for (const t of [w, WORDS[w]]) if (t) for (const [txt, v] of f) { if (t.includes(" ") ? txt.includes(t) : txt.split(/[^a-z0-9]+/).some(x => x.startsWith(t))) best = Math.max(best, v); else if (t.length > 4 && txt.split(/[^a-z0-9]+/).some(x => x.length > 3 && t.startsWith(x))) best = Math.max(best, v * .5); else if (v > 2 && txt.split(/[^a-z0-9]+/).some(x => near1(t, x))) best = Math.max(best, v * .6) } if (!best) { ok = false; break } score += best }
    }
    if (ok) scored.push([p, score]);
  }
  /* a 5.0 from three people shouldn't beat a 4.8 from eighty */
  const fair = (p: Place) => (p.stars * p.count + 4.2 * 15) / (p.count + 15), d = (p: Place) => o.near ? km(o.near, [p.lat, p.lng]) : 0;
  return scored.sort((a, b) => o.sort === "near" && o.near ? d(a[0]) - d(b[0]) : o.sort === "reviews" ? b[0].count - a[0].count : o.sort === "stars" ? fair(b[0]) - fair(a[0]) : b[1] - a[1] || fair(b[0]) - fair(a[0])).map(x => x[0]);
}
export const nowThere = () => { const f = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date()).map(x => [x.type, x.value])); return { day: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].indexOf(f.weekday), half: +f.hour * 2 + (+f.minute >= 30 ? 1 : 0) } };
export const clock = (h: number) => { const H = Math.floor(h / 2) % 24, m = h % 2 ? ":30" : ""; return h === 24 ? "noon" : h === 0 || h === 48 ? "midnight" : `${H % 12 || 12}${m} ${H < 12 ? "am" : "pm"}` };
/** Turns ?q=...&open=now into a query. Shared by the page address and the API. */
export function fromParams(u: URLSearchParams): Query {
  const list = (k: string) => u.get(k)?.split(",").filter(Boolean), at = u.get("open"), n = nowThere(), hood = u.get("where") ?? "";
  return { q: u.get("q") ?? "", group: u.get("group") ?? "", sub: u.get("type") ?? "", hood: HOODS[hood] ? hood : "", min: +(u.get("min") ?? 0) || 0, price: list("price")?.map(Number), features: list("has"), at: at === "now" ? n : at && /^\d+$/.test(at) ? { day: n.day, half: +at } : undefined, claimed: u.get("claimed") === "1", sort: u.get("sort") ?? "", near: HOODS[hood] };
}
export { PLACES };
