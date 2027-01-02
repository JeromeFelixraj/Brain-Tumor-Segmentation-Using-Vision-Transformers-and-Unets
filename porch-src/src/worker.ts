import { PLACES, REVIEWS } from "./data";
import { load } from "./data-remote";
import { fromParams, search } from "./search";
interface Env { BASE: string }
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b, null, 1), { status: s, headers: { "content-type": "application/json; charset=utf-8", "access-control-allow-origin": "*", "cache-control": "public, max-age=60" } });
export default { async fetch(req: Request, env: Env) {
  const u = new URL(req.url), p = u.pathname; if (req.method !== "GET" && req.method !== "HEAD") return json({ error: "This sample API is read-only" }, 405);
  if (p === "/robots.txt") return new Response("User-agent: *\nDisallow: /\n");
  if (p.startsWith("/api/places")) try { await load(env.BASE) } catch { return json({ error: "The sample data did not load. Please try again." }, 502) }
  if (p === "/api/places") { const all = search(PLACES, fromParams(u.searchParams)), n = Math.min(50, Math.max(1, +(u.searchParams.get("limit") ?? 20) || 20)), at = Math.max(0, +(u.searchParams.get("offset") ?? 0) || 0); return json({ note: "Sample data. Every business is made up.", total: all.length, offset: at, places: all.slice(at, at + n) }) }
  const one = p.match(/^\/api\/places\/([a-z0-9-]+)$/); if (one) { const x = PLACES.find(k => k.id === one[1]); return x ? json({ ...x, reviews: REVIEWS.filter(r => r.place === x.id).map(({ place, day, ...r }) => ({ ...r, daysAgo: day })) }) : json({ error: "No such place" }, 404) }
  if (p.startsWith("/api")) return json({ try: ["/api/places?q=plumber", "/api/places?type=bakery&min=4.5", "/api/places?where=Church Hill&open=now", "/api/places/curl-room"] }, p === "/api" ? 200 : 404);
  if (/\.[a-z0-9]+$/i.test(p)) return new Response("Not found", { status: 404 });
  const r = await fetch(`${env.BASE}/index.html`, { cf: { cacheTtlByStatus: { "200-299": 86400, "400-599": 0 }, cacheEverything: true } } as RequestInit);
  return r.ok ? new Response(r.body, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "public, max-age=120", "x-content-type-options": "nosniff", "referrer-policy": "strict-origin-when-cross-origin" } }) : new Response("The page didn't load. Please try again in a minute.", { status: 502 });
} };
