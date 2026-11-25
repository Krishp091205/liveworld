"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import "maplibre-gl/dist/maplibre-gl.css";
import type { GeoJSONSource, Map as MapLibreMap, StyleSpecification } from "maplibre-gl";
import { EventCard } from "./event-card";
import { formatLocalDate, formatLocalTime, formatPrice, getEventStatus } from "@/lib/format";
import type { LiveEvent } from "@/lib/types";

type FeatureProperties = {
  id: string;
  name: string;
  url: string;
  venue: string;
  city: string;
  date: string;
  price: string;
  status: string;
};

const DARK_STYLE: StyleSpecification = {
  version: 8,
  sources: {
    carto: {
      type: "raster",
      tiles: [
        "https://a.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}@2x.png",
        "https://b.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}@2x.png",
        "https://c.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}@2x.png",
      ],
      tileSize: 256,
      attribution:
        '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> © <a href="https://carto.com/attributions">CARTO</a>',
    },
  },
  layers: [{ id: "carto-dark", type: "raster", source: "carto" }],
};

function pointGeometry(coordinates: [number, number]) {
  return { type: "Point" as const, coordinates };
}

function geojson(events: LiveEvent[]) {
  return {
    type: "FeatureCollection" as const,
    features: events.flatMap((event) => {
      if (!event.coordinates) return [];
      const properties: FeatureProperties = {
        id: event.id,
        name: event.name,
        url: event.url,
        venue: event.venue ?? event.city ?? "Venue to be announced",
        city: [event.city, event.countryCode].filter(Boolean).join(", "),
        date: `${formatLocalDate(event.localDate)} · ${formatLocalTime(event.localTime)}`,
        price: formatPrice(event.priceRange) ?? "Price not published",
        status: { live: "Live now", tonight: "Tonight", upcoming: "Upcoming" }[getEventStatus(event)],
      };
      return [{
        type: "Feature" as const,
        geometry: pointGeometry([event.coordinates.lon, event.coordinates.lat]),
        properties,
      }];
    }),
  };
}

function buildPopupContent(properties: FeatureProperties): HTMLElement {
  const root = document.createElement("div");
  root.className = "w-64";

  const status = document.createElement("p");
  status.className = "text-[10px] font-semibold uppercase tracking-widest text-aqua-400";
  status.textContent = properties.status;

  const name = document.createElement("h3");
  name.className = "mt-1 text-sm font-semibold leading-snug";
  name.textContent = properties.name;

  const venue = document.createElement("p");
  venue.className = "mt-1 text-xs text-fog-400";
  venue.textContent = properties.venue;

  const date = document.createElement("p");
  date.className = "mt-2 text-xs text-fog-300";
  date.textContent = properties.date;

  const price = document.createElement("p");
  price.className = "mt-1 text-xs text-fog-500";
  price.textContent = properties.price;

  root.append(status, name, venue, date, price);

  if (properties.url) {
    const link = document.createElement("a");
    link.href = properties.url;
    link.target = "_blank";
    link.rel = "noopener noreferrer sponsored";
    link.className =
      "mt-3 inline-flex min-h-9 items-center rounded-lg bg-aqua-400 px-3 py-1.5 text-xs font-semibold text-night-950";
    link.textContent = "Buy tickets ↗ (tracked link)";
    root.append(link);
  }

  const detail = document.createElement("a");
  detail.href = `/events/${encodeURIComponent(properties.id)}`;
  detail.className = "mt-2 block text-xs text-fog-400 underline underline-offset-2";
  detail.textContent = "View event details";
  root.append(detail);

  return root;
}

function MapFallbackList({ events, note }: { events: LiveEvent[]; note: string }) {
  return (
    <div>
      <p className="mb-4 rounded-lg border border-amber-300/30 bg-amber-300/5 px-4 py-3 text-sm text-amber-300">
        {note}
      </p>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {events.map((event) => <EventCard key={event.id} event={event} />)}
      </div>
    </div>
  );
}

export function WorldMap({ events }: { events: LiveEvent[] }) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [failed, setFailed] = useState(false);
  const [loading, setLoading] = useState(true);
  const mappable = useMemo(() => events.filter((event) => event.coordinates), [events]);

  useEffect(() => {
    let disposed = false;
    let map: MapLibreMap | null = null;

    if (!mappable.length || !containerRef.current) {
      setLoading(false);
      return;
    }

    async function start() {
      try {
        const maplibregl = await import("maplibre-gl");
        if (disposed || !containerRef.current) return;

        const activeMap = new maplibregl.Map({
          container: containerRef.current,
          style: DARK_STYLE,
          center: [0, 20],
          zoom: 1,
          minZoom: 1,
          maxZoom: 12,
          renderWorldCopies: false,
          dragRotate: false,
          attributionControl: {},
        });
        map = activeMap;
        activeMap.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");

        activeMap.on("load", () => {
          if (disposed) return;
          activeMap.addSource("events", {
            type: "geojson",
            data: geojson(mappable),
            cluster: true,
            clusterMaxZoom: 10,
            clusterRadius: 44,
          });

          activeMap.addLayer({
            id: "clusters",
            type: "circle",
            source: "events",
            filter: ["has", "point_count"],
            paint: {
              "circle-color": ["step", ["get", "point_count"], "#4fe0c8", 10, "#ffc46b", 40, "#ff7286"],
              "circle-radius": ["step", ["get", "point_count"], 16, 10, 22, 40, 28],
              "circle-stroke-color": "#0b101a",
              "circle-stroke-width": 3,
            },
          });

          activeMap.addLayer({
            id: "cluster-count",
            type: "symbol",
            source: "events",
            filter: ["has", "point_count"],
            layout: { "text-field": ["get", "point_count_abbreviated"], "text-size": 12 },
            paint: { "text-color": "#070a10" },
          });

          activeMap.addLayer({
            id: "event-points",
            type: "circle",
            source: "events",
            filter: ["!", ["has", "point_count"]],
            paint: {
              "circle-color": "#4fe0c8",
              "circle-radius": 7,
              "circle-stroke-color": "#070a10",
              "circle-stroke-width": 2,
            },
          });

          activeMap.on("click", "clusters", async (event) => {
            const feature = event.features?.[0];
            const clusterId = feature?.properties?.cluster_id;
            if (typeof clusterId !== "number") return;
            const source = activeMap.getSource("events") as GeoJSONSource | undefined;
            const geometry = feature?.geometry as { coordinates?: unknown } | undefined;
            const coordinates = geometry?.coordinates as [number, number] | undefined;
            if (!source || !coordinates) return;
            try {
              const zoom = await source.getClusterExpansionZoom(clusterId);
              activeMap.easeTo({ center: coordinates, zoom });
            } catch {
              // Keep the current viewport if the cluster cannot expand.
            }
          });

          activeMap.on("click", "event-points", (event) => {
            const feature = event.features?.[0];
            if (!feature) return;
            const properties = feature.properties as unknown as FeatureProperties;
            const geometry = feature.geometry as { coordinates?: unknown };
            const coordinates = geometry.coordinates as [number, number] | undefined;
            if (!coordinates) return;
            new maplibregl.Popup({ offset: 14, maxWidth: "280px" })
              .setLngLat(coordinates)
              .setDOMContent(buildPopupContent(properties))
              .addTo(activeMap);
          });

          for (const layer of ["clusters", "event-points"]) {
            activeMap.on("mouseenter", layer, () => { activeMap.getCanvas().style.cursor = "pointer"; });
            activeMap.on("mouseleave", layer, () => { activeMap.getCanvas().style.cursor = ""; });
          }
        });

        setLoading(false);
      } catch {
        if (!disposed) {
          setFailed(true);
          setLoading(false);
        }
      }
    }

    void start();

    return () => {
      disposed = true;
      map?.remove();
    };
  }, [mappable]);

  if (failed) {
    return (
      <MapFallbackList
        events={events}
        note="The interactive map could not load on this device. Here is the same event list instead."
      />
    );
  }

  if (!mappable.length) {
    return (
      <MapFallbackList
        events={events}
        note="Ticketmaster did not supply map coordinates for these events, so the list is shown instead."
      />
    );
  }

  return (
    <section aria-label="Interactive event map">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-fog-400">
          Showing {mappable.length} of {events.length} events with map coordinates. Select a dot for details and a
          tracked ticket link.
        </p>
        <button
          type="button"
          onClick={() => setFailed(true)}
          className="rounded-lg border border-line px-3 py-1.5 text-xs text-fog-400 hover:border-aqua-400/50 hover:text-fog-100"
        >
          Switch to list
        </button>
      </div>
      <div className="relative overflow-hidden rounded-2xl border border-line bg-night-900">
        <div ref={containerRef} className="h-[60vh] min-h-[420px] w-full" aria-label="Map of events" role="application" />
        {loading ? (
          <div className="absolute inset-0 grid place-items-center bg-night-900/90">
            <div className="text-center">
              <div className="skeleton mx-auto h-10 w-10 rounded-full" />
              <p className="mt-3 text-sm text-fog-400">Loading the map…</p>
            </div>
          </div>
        ) : null}
      </div>
      <noscript>
        <MapFallbackList
          events={events}
          note="JavaScript is required for the interactive map. Here is the same event list instead."
        />
      </noscript>
    </section>
  );
}
