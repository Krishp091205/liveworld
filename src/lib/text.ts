import { findCity } from "./india";

/** Lower-case and strip accents, so "sao paulo" finds "São Paulo". */
export function fold(value: string): string {
  return value.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim();
}

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", ndash: "–", mdash: "—", hellip: "…", rsquo: "’", lsquo: "‘", ldquo: "“", rdquo: "”" };

/** WordPress feeds send names such as "Rock &#038; Roll". */
export function decode(value: string): string {
  return value.replace(/&(?:#(\d+)|#x([\da-f]+)|(\w+));/gi, (match, decimal, hex, name) => {
    const code = decimal ? Number(decimal) : hex ? Number.parseInt(hex, 16) : null;
    if (code !== null) return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : match;
    return ENTITIES[name] ?? match;
  });
}

/** Tidy feed text: no tags, no runs of spaces, cut at a word. */
export function tidy(value: string | null | undefined, max = 320): string | null {
  if (!value) return null;
  const text = decode(value.replace(/<[^>]*>/g, " ")).replace(/\s+/g, " ").trim();
  if (!text) return null;
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(" "), max - 40)).replace(/[\s,.;:–-]+$/, "")}…`;
}

/** One spelling per Indian city; "PUNE" becomes "Pune"; other mixed case is left alone. */
export function cityName(value: string | null | undefined): string | null {
  const text = value?.trim();
  if (!text) return null;
  const known = findCity(text);
  if (known) return known.name;
  if (text !== text.toUpperCase()) return text;
  return text.toLowerCase().replace(/(^|[\s'-])\p{L}/gu, (match) => match.toUpperCase());
}

/** Only http(s) links from a feed are ever rendered. */
export function safeUrl(value: string | null | undefined): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : null;
  } catch {
    return null;
  }
}

export function toNumber(value: unknown): number | null {
  if (value === undefined || value === null || value === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}
