import type { Coordinates } from "./types";

export const INDIA_ZONE = "Asia/Kolkata";

/** Mercator, in degrees, cropped to India. Must match scripts/build-india.mjs. */
const WEST = 67.8;
const mercator = (lat: number) => (180 / Math.PI) * Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360));
const TOP = mercator(37.4);

export const MAP_WIDTH = 29.8;
export const MAP_HEIGHT = Number((TOP - mercator(6.4)).toFixed(2));

export function onMap({ lat, lon }: Coordinates): { x: number; y: number } {
  return { x: lon - WEST, y: TOP - mercator(lat) };
}

interface City {
  name: string;
  state: string;
  lat: number;
  lon: number;
  also?: string[];
}

/** City centres, used for the outline map and to give each city one name. */
export const CITIES: City[] = [
  { name: "Ahmedabad", state: "Gujarat", lat: 23.02, lon: 72.57 },
  { name: "Bengaluru", state: "Karnataka", lat: 12.97, lon: 77.59, also: ["Bangalore"] },
  { name: "Bhopal", state: "Madhya Pradesh", lat: 23.26, lon: 77.41 },
  { name: "Bhubaneswar", state: "Odisha", lat: 20.3, lon: 85.82 },
  { name: "Chandigarh", state: "Chandigarh", lat: 30.73, lon: 76.78 },
  { name: "Chennai", state: "Tamil Nadu", lat: 13.08, lon: 80.27, also: ["Madras"] },
  { name: "Delhi", state: "Delhi", lat: 28.61, lon: 77.21, also: ["New Delhi", "Delhi NCR"] },
  { name: "Goa", state: "Goa", lat: 15.49, lon: 73.83, also: ["Panaji", "Panjim", "Anjuna", "Calangute", "Vagator", "Margao", "Pilerne"] },
  { name: "Gurugram", state: "Haryana", lat: 28.46, lon: 77.03, also: ["Gurgaon"] },
  { name: "Guwahati", state: "Assam", lat: 26.14, lon: 91.74 },
  { name: "Hyderabad", state: "Telangana", lat: 17.39, lon: 78.49, also: ["Secunderabad"] },
  { name: "Indore", state: "Madhya Pradesh", lat: 22.72, lon: 75.86 },
  { name: "Jaipur", state: "Rajasthan", lat: 26.91, lon: 75.79 },
  { name: "Kochi", state: "Kerala", lat: 9.93, lon: 76.27, also: ["Cochin", "Ernakulam"] },
  { name: "Kolkata", state: "West Bengal", lat: 22.57, lon: 88.36, also: ["Calcutta"] },
  { name: "Lucknow", state: "Uttar Pradesh", lat: 26.85, lon: 80.95 },
  { name: "Mumbai", state: "Maharashtra", lat: 19.08, lon: 72.88, also: ["Bombay"] },
  { name: "Nagpur", state: "Maharashtra", lat: 21.15, lon: 79.09 },
  { name: "Noida", state: "Uttar Pradesh", lat: 28.54, lon: 77.39 },
  { name: "Pune", state: "Maharashtra", lat: 18.52, lon: 73.86, also: ["Poona"] },
  { name: "Shillong", state: "Meghalaya", lat: 25.58, lon: 91.89 },
  { name: "Srinagar", state: "Jammu and Kashmir", lat: 34.08, lon: 74.8 },
  { name: "Thane", state: "Maharashtra", lat: 19.22, lon: 72.98 },
  { name: "Visakhapatnam", state: "Andhra Pradesh", lat: 17.69, lon: 83.22, also: ["Vizag"] },
];

const byName = new Map(CITIES.flatMap((city) => [city.name, ...(city.also ?? [])].map((name) => [name.toLowerCase(), city])));

export function findCity(name: string | null | undefined): City | null {
  return byName.get(name?.trim().toLowerCase() ?? "") ?? null;
}
