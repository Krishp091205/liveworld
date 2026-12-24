// MapLibre finds its worker next to its own file, which bundlers rename. Serve it from /public instead.
import { copyFileSync } from "node:fs";
copyFileSync("node_modules/maplibre-gl/dist/maplibre-gl-worker.mjs", "public/maplibre-gl-worker.mjs");
