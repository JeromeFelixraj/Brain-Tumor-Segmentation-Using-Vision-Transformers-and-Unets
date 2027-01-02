import L from "leaflet";
import { useEffect, useRef } from "react";
import type { Place } from "./data";
import { isOpen } from "./search";
import { go } from "./ui";
const esc = (s: string) => s.replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
/** The map. Places that are open at the chosen time are lit. */
export function PlaceMap({ list, at, hot, onHot, still, one, pad }: { list: Place[]; at: { day: number; half: number }; hot?: string; onHot?: (id: string) => void; still?: boolean; one?: boolean; pad?: [number, number] }) {
  const box = useRef<HTMLDivElement>(null), map = useRef<L.Map | null>(null), pins = useRef(new Map<string, L.Marker>()), seen = useRef("");
  useEffect(() => {
    const m = L.map(box.current!, { zoomControl: false, scrollWheelZoom: !still, attributionControl: true, zoomSnap: .25, dragging: !(still && matchMedia("(pointer:coarse)").matches) }).setView([37.546, -77.455], 12.5); map.current = m;
    L.control.zoom({ position: "topright" }).addTo(m); m.attributionControl.setPrefix(false);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 18, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors', referrerPolicy: "strict-origin-when-cross-origin" }).addTo(m);
    const ro = new ResizeObserver(() => m.invalidateSize({ pan: false })); ro.observe(box.current!); return () => { ro.disconnect(); m.remove(); map.current = null; pins.current.clear(); seen.current = "" };
  }, []);
  useEffect(() => {
    const m = map.current!, ids = new Set(list.map(p => p.id));
    pins.current.forEach((k, id) => { if (!ids.has(id)) { k.remove(); pins.current.delete(id) } });
    for (const p of list) { let k = pins.current.get(p.id); if (!k) { k = L.marker([p.lat, p.lng], { icon: L.divIcon({ className: "pin", html: "<i></i>", iconSize: [30, 30] }), title: p.name, alt: p.name, keyboard: true }).addTo(m); k.bindTooltip(`<b>${esc(p.name)}</b><br>${p.count ? `${p.stars.toFixed(1)} from ${p.count}` : "No reviews yet"}`, { direction: "top", offset: [0, -12] }); k.on("click", () => go(`/place/${p.id}`)); k.on("mouseover", () => onHot?.(p.id)); k.on("mouseout", () => onHot?.("")); pins.current.set(p.id, k) } const e = k.getElement(); e?.classList.toggle("lit", isOpen(p, at)); e?.classList.toggle("hot", hot === p.id) }
    const key = [...ids].sort().join(); if (key !== seen.current && list.length) { const was = seen.current; seen.current = key; if (one) m.setView([list[0].lat, list[0].lng], 15); else if (!still || !was) m.fitBounds(L.latLngBounds(list.map(p => [p.lat, p.lng])), { paddingTopLeft: pad ?? [40, 40], paddingBottomRight: pad && pad[0] > 100 ? [60, 190] : [40, 40], maxZoom: 15, animate: !!was }) }
  }, [list, at.day, at.half, hot]);
  /* evening comes down over the map */
  const h = at.half / 2, dark = h < 5 ? 1 : h < 8 ? 1 - (h - 5) / 3 : h < 16.5 ? 0 : h < 20 ? (h - 16.5) / 3.5 : 1;
  return <div className="map" style={{ "--dark": dark } as React.CSSProperties}><div ref={box} className="lm" /></div>;
}
