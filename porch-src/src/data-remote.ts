/* The API's copy of ./data, read from one JSON file. A real build swaps this for the database. */
export let PLACES: any[] = [], REVIEWS: any[] = [], SUBS: any[] = [], GROUPS: any[] = [], HOODS: Record<string, [number, number]> = {};
export async function load(base: string) { if (PLACES.length) return; const r = await fetch(`${base}/data.json`, { cf: { cacheTtlByStatus: { "200-299": 86400, "400-599": 0 }, cacheEverything: true } } as RequestInit); if (!r.ok) throw new Error("data"); ({ PLACES, REVIEWS, SUBS, GROUPS, HOODS } = await r.json() as any) }
