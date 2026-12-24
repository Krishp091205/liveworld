// Builds the two land shapes used by the maps from Natural Earth data (public domain).
// Run with: npm run build:land
import { readFileSync, writeFileSync } from "node:fs";
import { geoEquirectangular, geoPath, geoArea } from "d3-geo";
import { feature } from "topojson-client";

const topology = JSON.parse(readFileSync("node_modules/world-atlas/land-110m.json", "utf8"));
const land = feature(topology, topology.objects.land);
const geometry = land.type === "FeatureCollection" ? land.features[0].geometry : land.geometry;
// Antarctica has no listings and wastes a third of the map.
geometry.coordinates = geometry.coordinates.filter(
  (polygon) => !polygon[0].every(([, lat]) => lat < -60) && geoArea({ type: "Polygon", coordinates: polygon }) > 0.00004
);

const project = geoEquirectangular().translate([180, 90]).scale(180 / Math.PI).precision(0.2);
const path = geoPath(project).digits(1)(geometry);
writeFileSync(
  "public/land.svg",
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 6 360 142" preserveAspectRatio="none"><path fill="#f7fafb" d="${path}"/></svg>\n`
);

// The projected rings are already cut at the antimeridian, so reuse them as plain polygons.
const rings = path.split("Z").filter(Boolean).map((part) => {
  const points = part.replace("M", "").split("L").map((pair) => {
    const [x, y] = pair.split(",").map(Number);
    return [Number((x - 180).toFixed(1)), Number((90 - y).toFixed(1))];
  });
  return [...points, points[0]];
});
writeFileSync(
  "public/land.json",
  JSON.stringify({ type: "Feature", properties: {}, geometry: { type: "MultiPolygon", coordinates: rings.map((ring) => [ring]) } })
);
