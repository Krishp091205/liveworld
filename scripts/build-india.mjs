// Builds the India outline used by both maps from Natural Earth's India view of the border (public domain).
// Download ne_10m_admin_0_countries_ind.geojson from github.com/nvkelso/natural-earth-vector, then run:
//   node scripts/build-india.mjs path/to/ne_10m_admin_0_countries_ind.geojson
import { readFileSync, writeFileSync } from "node:fs";

const world = JSON.parse(readFileSync(process.argv[2], "utf8"));
const india = world.features.find((feature) => feature.properties.ADM0_A3 === "IND");

/** Douglas-Peucker: drop points that sit within `tolerance` degrees of a straight line. */
function simplify(points, tolerance) {
  if (points.length < 3) return points;
  const [a, b] = [points[0], points.at(-1)];
  const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
  let far = 0;
  let index = 0;
  for (let i = 1; i < points.length - 1; i += 1) {
    const [x, y] = points[i];
    const distance = length
      ? Math.abs((b[0] - a[0]) * (a[1] - y) - (a[0] - x) * (b[1] - a[1])) / length
      : Math.hypot(x - a[0], y - a[1]);
    if (distance > far) [far, index] = [distance, i];
  }
  if (far <= tolerance) return [a, b];
  return [...simplify(points.slice(0, index + 1), tolerance).slice(0, -1), ...simplify(points.slice(index), tolerance)];
}

const round = (value) => Number(value.toFixed(2));
const rings = india.geometry.coordinates
  .map(([outer]) => {
    const half = Math.floor(outer.length / 2);
    return [...simplify(outer.slice(0, half + 1), 0.03).slice(0, -1), ...simplify(outer.slice(half), 0.03)];
  })
  .filter((ring) => ring.length > 5)
  .map((ring) => ring.map(([lon, lat]) => [round(lon), round(lat)]));

writeFileSync(
  "public/india.json",
  JSON.stringify({ type: "Feature", properties: {}, geometry: { type: "MultiPolygon", coordinates: rings.map((ring) => [ring]) } })
);

// Same projection as src/lib/india.ts.
const mercator = (lat) => (180 / Math.PI) * Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360));
const top = mercator(37.4);
const path = rings
  .map((ring) => `M${ring.map(([lon, lat]) => `${(lon - 67.8).toFixed(2)},${(top - mercator(lat)).toFixed(2)}`).join("L")}Z`)
  .join("");
writeFileSync("src/data/india-path.ts", `/** Built by scripts/build-india.mjs. */\nexport const INDIA_PATH =\n  "${path}";\n`);
