import type { EventPriceRange, LiveEvent, TmEvent, TmImage, TmVenue } from "./types";

function pickImage(images: TmImage[] | undefined, venueImages: TmImage[] | undefined): string | null {
  const list = [...(images ?? []), ...(venueImages ?? [])];
  const landscape = list.find((image) => image.url && image.ratio === "16_9");
  const first = list.find((image) => image.url);
  return landscape?.url ?? first?.url ?? null;
}

function toNumber(value: string | number | undefined): number | null {
  if (value === undefined || value === null || value === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

export function normalizeEvent(raw: TmEvent): LiveEvent | null {
  if (!raw?.id || !raw?.name) return null;

  const venue: TmVenue | undefined = raw._embedded?.venues?.[0];
  const place = raw.place;
  const lat = toNumber(venue?.location?.latitude ?? place?.location?.latitude);
  const lon = toNumber(venue?.location?.longitude ?? place?.location?.longitude);

  const primaryClassification = raw.classifications?.find((item) => item.primary) ?? raw.classifications?.[0];
  const price = raw.priceRanges?.[0];

  return {
    id: raw.id,
    name: raw.name,
    url: raw.url ?? "",
    imageUrl: pickImage(raw.images, venue?.images),
    localDate: raw.dates?.start?.localDate ?? null,
    localTime: raw.dates?.start?.localTime ?? null,
    dateTime: raw.dates?.start?.dateTime ?? null,
    endDate: raw.dates?.end?.dateTime ?? null,
    timezone: raw.dates?.timezone ?? venue?.timezone ?? null,
    statusCode: raw.dates?.status?.code ?? null,
    venue: venue?.name ?? place?.name ?? null,
    city: venue?.city?.name ?? place?.city?.name ?? null,
    state: venue?.state?.name ?? venue?.state?.stateCode ?? place?.state?.name ?? place?.state?.stateCode ?? null,
    country: venue?.country?.name ?? place?.country?.name ?? null,
    countryCode: venue?.country?.countryCode ?? place?.country?.countryCode ?? null,
    coordinates: lat !== null && lon !== null ? { lat, lon } : null,
    segment: primaryClassification?.segment?.name ?? null,
    genre: primaryClassification?.genre?.name ?? null,
    priceRange:
      price?.currency && typeof price.min === "number" && typeof price.max === "number"
        ? ({ currency: price.currency, min: price.min, max: price.max } satisfies EventPriceRange)
        : null,
    attractions: (raw._embedded?.attractions ?? []).map((item) => item.name).filter((name): name is string => Boolean(name)),
  };
}
