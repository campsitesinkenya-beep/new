"use client";
import "leaflet/dist/leaflet.css";
import { useRef, useEffect, useState } from "react";
import { artwork } from "../lib/basics";
import { Expand, MapPin, RefreshCw } from "lucide-react";
import { hasMapLocation } from "../lib/map-location";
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
export function MapView({ items, directory = false, listHref }) {
  const ref = useRef(null);
  const reset = useRef(null);
  const retry = useRef(null);
  const [status, setStatus] = useState("loading");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const container = ref.current;
    let map,
      resize,
      deadline,
      watcher,
      stopped = false;
    let tileLoaded = false;
    const sites = items.filter(hasMapLocation);
    function startTileWait() {
      tileLoaded = false;
      clearTimeout(deadline);
      deadline = setTimeout(() => {
        if (!stopped && !tileLoaded) setStatus("tiles");
      }, 12000);
    }
    async function mount() {
      // The map code is large, so a map further down waits until it is near.
      await new Promise((ready) => {
        watcher = new IntersectionObserver(
          (entries) => entries.some((x) => x.isIntersecting) && ready(),
          { rootMargin: "500px" },
        );
        watcher.observe(container);
      });
      watcher.disconnect();
      if (stopped) return;
      const L = await import("leaflet");
      if (stopped) return;
      const kenya = L.latLngBounds([
        [-4.8, 33.8],
        [5, 42],
      ]);
      map = L.map(container, {
        scrollWheelZoom: false,
        minZoom: 4,
        maxZoom: 18,
        maxBounds: [
          [-18, 20],
          [19, 54],
        ],
        maxBoundsViscosity: 0.75,
        zoomSnap: 0.5,
      });
      const tiles = L.tileLayer(
        "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
        {
          attribution:
            '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>',
          maxZoom: 18,
          noWrap: true,
          referrerPolicy: "strict-origin-when-cross-origin",
        },
      );
      tiles.on("loading", startTileWait);
      tiles.on("tileload", () => {
        tileLoaded = true;
        clearTimeout(deadline);
        if (!stopped) setStatus("ready");
      });
      tiles.on("load", () => {
        clearTimeout(deadline);
        if (!tileLoaded && !stopped) setStatus("tiles");
      });
      tiles.addTo(map);
      retry.current = () => {
        setStatus("loading");
        startTileWait();
        tiles.redraw();
      };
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
        ? L.latLngBounds(sites.map((c) => [Number(c.lat), Number(c.lng)]))
        : kenya;
      const fit = (bounds) =>
        map.fitBounds(bounds, {
          padding: [26, 28],
          maxZoom: 14,
          animate: false,
        });
      let hasView = false;
      function sizeMap() {
        if (!container.clientWidth || !container.clientHeight || stopped)
          return;
        map.invalidateSize({
          animate: false,
          pan: false,
          debounceMoveend: true,
        });
        if (!hasView) {
          hasView = true;
          fit(initial);
          renderPins();
        }
      }
      resize = new ResizeObserver(sizeMap);
      resize.observe(container);
      sizeMap();
      map.on("zoomend", renderPins);
      reset.current = () => fit(directory ? kenya : initial);
    }
    mount().catch(() => {
      if (!stopped) setStatus("failed");
    });
    return () => {
      stopped = true;
      watcher?.disconnect();
      clearTimeout(deadline);
      resize?.disconnect();
      reset.current = null;
      retry.current = null;
      map?.remove();
    };
  }, [items, directory, attempt]);

  const failed = status === "tiles" || status === "failed";
  const first = items.find(hasMapLocation);
  const osmHref =
    first && !directory
      ? "https://www.openstreetmap.org/?mlat=" +
        Number(first.lat) +
        "&mlon=" +
        Number(first.lng) +
        "#map=14/" +
        Number(first.lat) +
        "/" +
        Number(first.lng)
      : null;

  return (
    <div className="ck-kenya">
      {directory && (
        <div className="map-key">
          <span>
            <MapPin size={17} />{" "}
            {first
              ? "Tap a tent pin to see campsites."
              : "These camps are not on the map yet."}
          </span>
          <button type="button" onClick={() => reset.current?.()}>
            <Expand size={16} /> All Kenya
          </button>
        </div>
      )}
      <div
        ref={ref}
        role="region"
        aria-label="Campsite map"
        className="ck-map-surface"
      />
      {status === "loading" && <small role="status">Loading the map…</small>}
      {failed && (
        <div className="ck-map-message">
          <p role="status">
            {status === "tiles"
              ? "The map picture did not load. You can still use the campsite pins."
              : "The map did not load."}
          </p>
          <button
            type="button"
            onClick={() => {
              if (retry.current) retry.current();
              else {
                setStatus("loading");
                setAttempt((value) => value + 1);
              }
            }}
          >
            <RefreshCw size={15} /> Try again
          </button>
          {osmHref && <a href={osmHref}>Open in OpenStreetMap</a>}
          {listHref && <a href={listHref}>See list instead</a>}
        </div>
      )}
    </div>
  );
}
