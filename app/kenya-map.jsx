"use client";
import { useRef, useEffect, useState } from "react";
import { artwork } from "../lib/data";
import { Expand } from "lucide-react";
function link(label, href) {
  const el = document.createElement("a");
  el.textContent = label;
  el.href = href;
  return el;
}
function groupPoints(map, sites) {
  const groups = [];
  for (const site of sites) {
    const point = map.project([site.lat, site.lng]);
    let group = groups.find(
      (g) =>
        Math.abs(g.point.x - point.x) < 45 &&
        Math.abs(g.point.y - point.y) < 43,
    );
    if (!group) {
      group = { point, items: [] };
      groups.push(group);
    }
    group.items.push(site);
  }
  return groups;
}
export function MapView({ items, counties, county }) {
  const ref = useRef(null),
    reset = useRef(null);
  const [message, setMessage] = useState("Loading map…");
  useEffect(() => {
    let map,
      stopped = false;
    const controller = new AbortController();
    const sites = items.filter(
      (c) =>
        c.lat != null &&
        c.lng != null &&
        Number.isFinite(+c.lat) &&
        Number.isFinite(+c.lng),
    );
    async function mount() {
      const L = await import("leaflet");
      if (stopped) return;
      map = L.map(ref.current, {
        scrollWheelZoom: false,
        preferCanvas: true,
        maxZoom: 18,
        zoomSnap: 0.5,
      });
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution:
          '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
        maxZoom: 18,
      }).addTo(map);
      const markers = L.layerGroup().addTo(map);
      function renderPins() {
        markers.clearLayers();
        for (const group of groupPoints(map, sites)) {
          const first = group.items[0],
            n = group.items.length;
          const icon = document.createElement("div");
          const img = document.createElement("img");
          img.alt = "";
          img.src = "/tent-pin-" + artwork(first) + ".webp";
          icon.append(img);
          if (n > 1) {
            const label = document.createElement("b");
            label.textContent = String(n);
            icon.append(label);
          }
          const title = n === 1 ? first.name : n + " campsites";
          const marker = L.marker([first.lat, first.lng], {
            title,
            alt: title,
            icon: L.divIcon({
              className: "ck-pin",
              html: icon,
              iconSize: [46, 46],
              iconAnchor: [23, 40],
              popupAnchor: [0, -37],
            }),
          });
          marker.on("add", () =>
            marker.getElement().setAttribute("aria-label", title),
          );
          const pop = document.createElement("div");
          pop.className = "pin-links";
          for (const camp of group.items)
            pop.append(
              link(camp.name, "/campsites/" + encodeURIComponent(camp.slug)),
            );
          if (n > 1 && map.getZoom() < 18) {
            const zoom = document.createElement("button");
            zoom.type = "button";
            zoom.textContent = "Zoom in";
            zoom.onclick = () => {
              map.closePopup();
              map.setView(
                [first.lat, first.lng],
                Math.min(18, map.getZoom() + 2),
              );
            };
            pop.prepend(zoom);
          }
          marker
            .bindPopup(pop, { maxHeight: 196, minWidth: 150, maxWidth: 230 })
            .addTo(markers);
        }
      }
      const initial = sites.length
        ? L.latLngBounds(sites.map((c) => [c.lat, c.lng]))
        : L.latLngBounds([
            [-4.8, 33.8],
            [5, 42],
          ]);
      const fit = (b) =>
        map.fitBounds(b, { padding: [30, 34], maxZoom: 14, animate: false });
      fit(initial);
      renderPins();
      map.on("zoomend", renderPins);
      reset.current = () => fit(initial);
      if (!counties) {
        setMessage("");
        return;
      }
      try {
        const res = await fetch("/kenya-counties.geojson", {
          signal: controller.signal,
        });
        if (!res.ok) throw Error();
        const data = await res.json();
        if (stopped) return;
        const byId = new Map(counties.map((c) => [c.id, c]));
        let selected;
        const shapes = L.geoJSON(data, {
          style: (f) => ({
            color: "#22593a",
            weight: 1.6,
            fillColor:
              byId.get(f.properties.id)?.slug === county
                ? "#f8792a"
                : "#75ad68",
            fillOpacity:
              byId.get(f.properties.id)?.slug === county ? 0.31 : 0.13,
          }),
          onEachFeature(feature, layer) {
            const area = byId.get(feature.properties.id);
            if (!area) return;
            if (area.slug === county) selected = layer;
            const text = document.createElement("span");
            text.textContent = area.name + " County";
            const pop = document.createElement("div");
            pop.className = "pin-links";
            pop.append(
              link(
                area.name + " County →",
                "/counties/" + encodeURIComponent(area.slug),
              ),
            );
            const zoom = document.createElement("button");
            zoom.type = "button";
            zoom.textContent = "Zoom to county";
            zoom.onclick = () => {
              map.closePopup();
              fit(layer.getBounds());
            };
            pop.append(zoom);
            layer.bindTooltip(text, { sticky: true }).bindPopup(pop);
            layer.on("mouseover", () =>
              layer.setStyle({ weight: 2.5, fillOpacity: 0.32 }),
            );
            layer.on("mouseout", () => shapes.resetStyle(layer));
          },
        }).addTo(map);
        reset.current = () => fit(shapes.getBounds());
        if (selected && !sites.length) fit(selected.getBounds());
        setMessage("");
      } catch {
        if (!stopped)
          setMessage(
            "County outlines unavailable. Campsite pins are still active.",
          );
      }
    }
    mount().catch(() => {
      if (!stopped)
        setMessage("Map unavailable. Use the campsite links instead.");
    });
    return () => {
      stopped = true;
      controller.abort();
      reset.current = null;
      map?.remove();
    };
  }, [items, counties, county]);
  return (
    <div className="ck-kenya">
      {counties && (
        <div className="map-key">
          <span>Choose a tent to see camps or tap a county to explore it.</span>
          <button type="button" onClick={() => reset.current?.()}>
            <Expand size={16} />
            All Kenya
          </button>
        </div>
      )}
      <div
        ref={ref}
        role="region"
        aria-label="Campsite map"
        className="ck-map-surface"
      />
      {message && <small role="status">{message}</small>}
    </div>
  );
}
