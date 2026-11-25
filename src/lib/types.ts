export type CategoryKey = "music" | "sports" | "arts" | "family";

export type DateFilter = "tonight" | "weekend" | "week" | "any";

export interface Filters {
  q: string;
  category: CategoryKey | "";
  date: DateFilter;
  city: string;
  country: string;
  view: "list" | "map";
}

export interface SearchOptions {
  keyword?: string;
  city?: string;
  country?: string;
  category?: CategoryKey | "";
  from?: string;
  to?: string;
  page?: number;
  size?: number;
  sort?: string;
}

export interface EventImage {
  url: string;
  ratio?: string;
  width?: number;
  height?: number;
  fallback?: boolean;
}

export interface EventPriceRange {
  currency: string;
  min: number;
  max: number;
}

export interface Coordinates {
  lat: number;
  lon: number;
}

export interface LiveEvent {
  id: string;
  name: string;
  url: string;
  imageUrl: string | null;
  localDate: string | null;
  localTime: string | null;
  dateTime: string | null;
  endDate: string | null;
  timezone: string | null;
  statusCode: string | null;
  venue: string | null;
  city: string | null;
  state: string | null;
  country: string | null;
  countryCode: string | null;
  coordinates: Coordinates | null;
  segment: string | null;
  genre: string | null;
  priceRange: EventPriceRange | null;
  attractions: string[];
}

export type EventStatus = "live" | "tonight" | "upcoming";

export interface EventGroup {
  key: string;
  city: string;
  region: string;
  timezone: string;
  events: LiveEvent[];
}

/* Minimal shapes for the fields we consume from Ticketmaster Discovery API v2. */

export interface TmImage {
  url?: string;
  ratio?: string;
  width?: number;
  height?: number;
  fallback?: boolean;
}

export interface TmVenue {
  name?: string;
  city?: { name?: string };
  state?: { name?: string; stateCode?: string };
  country?: { name?: string; countryCode?: string };
  location?: { latitude?: string | number; longitude?: string | number };
  timezone?: string;
  images?: TmImage[];
}

export interface TmClassification {
  primary?: boolean;
  segment?: { name?: string };
  genre?: { name?: string };
}

export interface TmEvent {
  id?: string;
  name?: string;
  url?: string;
  images?: TmImage[];
  dates?: {
    start?: {
      localDate?: string;
      localTime?: string;
      dateTime?: string;
    };
    end?: { dateTime?: string };
    timezone?: string;
    status?: { code?: string };
  };
  priceRanges?: Array<{
    currency?: string;
    min?: number;
    max?: number;
  }>;
  classifications?: TmClassification[];
  _embedded?: {
    venues?: TmVenue[];
    attractions?: Array<{ name?: string }>;
  };
  place?: {
    name?: string;
    city?: { name?: string };
    state?: { name?: string; stateCode?: string };
    country?: { name?: string; countryCode?: string };
    location?: { latitude?: string | number; longitude?: string | number };
  };
}

export interface TmEventsResponse {
  _embedded?: { events?: TmEvent[] };
  page?: { totalElements?: number };
}

export interface ApiError {
  type: string;
  title: string;
  status: number;
  detail: string;
}

export type EventsResult =
  | { ok: true; events: LiveEvent[]; total: number }
  | { ok: false; error: ApiError };

export type EventResult =
  | { ok: true; event: LiveEvent }
  | { ok: false; error: ApiError };
