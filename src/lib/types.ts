export type CategoryKey = "music" | "sports" | "arts" | "family";

export type DateFilter = "tonight" | "weekend" | "week" | "any";

export type SourceId = "ticketmaster" | "ticketfairy" | "paris" | "helsinki";

export interface Filters {
  q: string;
  category: CategoryKey | "";
  date: DateFilter;
  city: string;
  country: string;
  view: "list" | "map";
  /** How many rows to show when a single city is open. */
  show: number;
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
  source: SourceId;
  name: string;
  description: string | null;
  url: string;
  imageUrl: string | null;
  imageCredit: string | null;
  /** Calendar date and clock time at the venue. */
  localDate: string | null;
  localTime: string | null;
  /** UTC instants. */
  dateTime: string | null;
  endDate: string | null;
  timezone: string | null;
  statusCode: string | null;
  venue: string | null;
  city: string | null;
  state: string | null;
  countryCode: string | null;
  coordinates: Coordinates | null;
  category: CategoryKey | null;
  genre: string | null;
  priceRange: EventPriceRange | null;
  /** Used when a source says free or paid but gives no figure. */
  priceNote: string | null;
  attractions: string[];
}

/** One performance, as UTC instants. */
export interface Slot {
  start: string;
  end: string | null;
}

/** A listing from an open feed. It can run on many nights; one slot is picked per search. */
export interface Listing {
  event: Omit<LiveEvent, "localDate" | "localTime" | "dateTime" | "endDate"> & { timezone: string };
  slots: Slot[];
}

export type EventStatus = "live" | "tonight" | "upcoming";

export interface EventGroup {
  key: string;
  city: string;
  region: string;
  timezone: string | null;
  events: LiveEvent[];
}

export interface SourceStatus {
  id: SourceId;
  ok: boolean;
  count: number;
  /** When this copy of the feed was downloaded. Null for sources that failed. */
  fetchedAt: string | null;
}

export interface ApiError {
  type: string;
  title: string;
  status: number;
  detail: string;
}

export type EventsResult =
  | { ok: true; events: LiveEvent[]; countries: string[]; sources: SourceStatus[] }
  | { ok: false; error: ApiError };

export type EventResult = { ok: true; event: LiveEvent } | { ok: false; error: ApiError };
