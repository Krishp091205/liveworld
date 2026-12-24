"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import "maplibre-gl/dist/maplibre-gl.css";
import type { GeoJSONSource, Map as MapLibreMap, StyleSpecification } from "maplibre-gl";
import { formatLocalDate, formatLocalTime, formatPrice } from "@/lib/format";
import type { LiveEvent } from "@/lib/types";

/**
 * From far away the map shows our own outline of India, with the border as India draws it. Street tiles
 * take over only at city scale, where no national border is in view.
 */
const STYLE: StyleSpecification = {
  version: 8,
  sources: {
    land: { type: "geojson", data: "/india.json" },
    streets: {
      type: "raster",
      tiles: ["a", "b", "c"].map((host) => `https://${host}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}@2x.png`),
      tileSize: 256,
      attribution:
        '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> © <a href="https://carto.com/attributions">CARTO</a>',
    },
  },
  layers: [
    { id: "sea", type: "background", paint: { "background-color": "#c2cfd8" } },
    { id: "land", type: "fill", source: "land", paint: { "fill-color": "#f7fafb" } },
    { id: "streets", type: "raster", source: "streets", minzoom: 9 },
  ],
};

function collection(events: LiveEvent[]) {
  return {
    type: "FeatureCollection" as const,
    features: events.flatMap((event) => event.coordinates ? [{
      type: "Feature" as const,
      geometry: { type: "Point" as const, coordinates: [event.coordinates.lon, event.coordinates.lat] },
      properties: { id: event.id },
    }] : []),
  };
}

function popupFor(events: LiveEvent[]): HTMLElement {
  const root = document.createElement("div");
  root.style.maxHeight = "260px";
  root.style.overflowY = "auto";
  for (const event of events) {
    const link = document.createElement("a");
    link.href = `/events/${encodeURIComponent(event.id)}`;
    link.className = "block border-t border-line py-2.5 pr-4 first:border-t-0 first:pt-0";
    const name = document.createElement("strong");
    name.className = "block leading-snug underline underline-offset-2";
    name.textContent = event.name;
    const when = document.createElement("span");
    when.className = "mt-1 block text-ink-2";
    when.textContent = [
      `${formatLocalDate(event.localDate)}, ${formatLocalTime(event.localTime)}`, event.venue, formatPrice(event),
    ].filter(Boolean).join(" · ");
    link.append(name, when);
    root.append(link);
  }
  return root;
}

export function StreetMap({ events, listHref }: { events: LiveEvent[]; listHref: string }) {
  const container = useRef<HTMLDivElement | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");
  const mapped = useMemo(() => events.filter((event) => event.coordinates), [events]);

  useEffect(() => {
    if (!mapped.length || !container.current) return;
    let disposed = false;
    let map: MapLibreMap | null = null;
    const byId = new Map(mapped.map((event) => [event.id, event]));

    async function start() {
      try {
        const maplibre = await import("maplibre-gl");
        if (disposed || !container.current) return;
        maplibre.setWorkerUrl("/maplibre-gl-worker.mjs");
        const active = new maplibre.Map({
          container: container.current,
          style: STYLE,
          center: [80, 22.5],
          zoom: 3.4,
          minZoom: 2.8,
          maxBounds: [[55, -2], [109, 44]],
          maxZoom: 16,
          dragRotate: false,
          cooperativeGestures: true,
        });
        map = active;
        active.addControl(new maplibre.NavigationControl({ showCompass: false }), "top-right");

        active.on("load", () => {
          if (disposed) return;
          active.addSource("events", { type: "geojson", data: collection(mapped), cluster: true, clusterMaxZoom: 14, clusterRadius: 46 });
          active.addLayer({
            id: "clusters", type: "circle", source: "events", filter: ["has", "point_count"],
            paint: {
              "circle-color": "#ffb938",
              "circle-radius": ["step", ["get", "point_count"], 17, 10, 21, 50, 27],
              "circle-stroke-color": "#0f1f3a",
              "circle-stroke-width": 2,
            },
          });
          active.addLayer({
            id: "points", type: "circle", source: "events", filter: ["!", ["has", "point_count"]],
            paint: { "circle-color": "#0f1f3a", "circle-radius": 9, "circle-stroke-color": "#ffb938", "circle-stroke-width": 3 },
          });
          active.addLayer({
            id: "counts", type: "symbol", source: "events", filter: ["has", "point_count"],
            layout: { "text-field": ["get", "point_count_abbreviated"], "text-size": 14, "text-allow-overlap": true },
            paint: { "text-color": "#0f1f3a" },
          });

          const bounds = new maplibre.LngLatBounds();
          for (const { coordinates } of mapped) if (coordinates) bounds.extend([coordinates.lon, coordinates.lat]);
          // One city fills the map; anything wider shows the whole country.
          const wide = bounds.getEast() - bounds.getWest() > 1 || bounds.getNorth() - bounds.getSouth() > 1;
          active.fitBounds(wide ? [[68.1, 6.7], [97.4, 37.1]] : bounds, { padding: wide ? 16 : 60, maxZoom: 13, animate: false });

          const open = (at: [number, number], ids: string[]) => {
            const found = ids.map((id) => byId.get(id)).filter((event): event is LiveEvent => Boolean(event));
            new maplibre.Popup({ offset: 14, maxWidth: "300px" }).setLngLat(at).setDOMContent(popupFor(found)).addTo(active);
          };

          active.on("click", "clusters", async (event) => {
            const feature = event.features?.[0];
            const source = active.getSource("events") as GeoJSONSource | undefined;
            if (!feature || !source || feature.geometry.type !== "Point") return;
            const at = feature.geometry.coordinates as [number, number];
            const id = Number(feature.properties.cluster_id);
            const zoom = await source.getClusterExpansionZoom(id);
            // Many shows at one venue never split apart, so list them instead.
            if (zoom > 14) {
              const leaves = await source.getClusterLeaves(id, 50, 0);
              open(at, leaves.map((leaf) => String(leaf.properties?.id)));
            } else {
              const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
              active.easeTo({ center: at, zoom, animate: !still });
            }
          });
          active.on("click", "points", (event) => {
            const feature = event.features?.[0];
            if (feature?.geometry.type !== "Point") return;
            open(feature.geometry.coordinates as [number, number], [String(feature.properties.id)]);
          });
          for (const layer of ["clusters", "points"]) {
            active.on("mouseenter", layer, () => { active.getCanvas().style.cursor = "pointer"; });
            active.on("mouseleave", layer, () => { active.getCanvas().style.cursor = ""; });
          }
          setState("ready");
        });
      } catch {
        if (!disposed) setState("failed");
      }
    }

    void start();
    return () => {
      disposed = true;
      map?.remove();
    };
  }, [mapped]);

  if (state === "failed" || !mapped.length) {
    return (
      <div className="rounded-lg bg-paper px-5 py-10">
        <p className="max-w-prose">
          {mapped.length ? "The map could not start on this device." : "These shows were listed without a map position."}
        </p>
        <a href={listHref} className="button mt-5">Show as a list</a>
      </div>
    );
  }

  return (
    <div>
      <p className="mb-3 text-ink-2">
        {mapped.length === events.length
          ? "Tap a circle to zoom in, or a dot for the show."
          : `${mapped.length} of ${events.length} shows have a map position. Tap a circle to zoom in.`}
      </p>
      <div className="relative overflow-hidden rounded-lg">
        <div ref={container} className="h-[65svh] min-h-96 w-full" role="region" aria-label="Map of shows" />
        {state === "loading" ? <div className="absolute inset-0 grid place-items-center bg-line font-semibold">Loading the map</div> : null}
      </div>
    </div>
  );
}
