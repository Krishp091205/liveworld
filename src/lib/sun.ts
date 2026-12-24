const RAD = Math.PI / 180;
const DAY = 86_400_000;

/** Where the sun is directly overhead. Accurate to about a degree, plenty for a world map. */
export function subsolarPoint(instant: number): { lat: number; lon: number } {
  const days = (instant - Date.UTC(2000, 0, 1, 12)) / DAY;
  const meanLongitude = (280.46 + 0.9856474 * days) % 360;
  const anomaly = ((357.528 + 0.9856003 * days) % 360) * RAD;
  const longitude = (meanLongitude + 1.915 * Math.sin(anomaly) + 0.02 * Math.sin(2 * anomaly)) * RAD;
  const tilt = 23.439 * RAD;
  const lat = Math.asin(Math.sin(tilt) * Math.sin(longitude)) / RAD;
  const ascension = Math.atan2(Math.cos(tilt) * Math.sin(longitude), Math.cos(longitude)) / RAD;
  const equationOfTime = ((meanLongitude - ascension + 540) % 360) - 180;
  const hours = (((instant % DAY) + DAY) % DAY) / 3_600_000;
  const lon = ((180 - hours * 15 - equationOfTime + 540) % 360) - 180;
  return { lat, lon };
}

export function isDark(lat: number, lon: number, instant: number): boolean {
  const sun = subsolarPoint(instant);
  const altitude =
    Math.sin(lat * RAD) * Math.sin(sun.lat * RAD) +
    Math.cos(lat * RAD) * Math.cos(sun.lat * RAD) * Math.cos((lon - sun.lon) * RAD);
  return altitude < 0;
}

/** SVG path of the night side on a 360 × 180 map, x = longitude + 180, y = 90 − latitude. */
export function nightPath(instant: number): string {
  const sun = subsolarPoint(instant);
  // At the exact equinox the edge is vertical; a hair of tilt keeps the maths finite.
  const tilt = Math.tan((Math.abs(sun.lat) < 0.3 ? 0.3 * (sun.lat < 0 ? -1 : 1) : sun.lat) * RAD);
  const edge: string[] = [];
  for (let x = 0; x <= 360; x += 3) {
    const lat = Math.atan(-Math.cos((x - 180 - sun.lon) * RAD) / tilt) / RAD;
    edge.push(`${x},${(90 - lat).toFixed(1)}`);
  }
  const darkPole = sun.lat > 0 ? 180 : 0;
  return `M0,${darkPole}L${edge.join("L")}L360,${darkPole}Z`;
}
