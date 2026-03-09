// SerpAPI Google Maps search params
export interface SerpApiSearchParams {
  q: string;
  ll?: string;
  location?: string;
  type?: string;
  start?: number;
}

// Raw SerpAPI local result (subset of fields we use)
export interface LocalResult {
  position?: number;
  title?: string;
  place_id?: string;
  gps_coordinates?: { latitude: number; longitude: number };
  rating?: number;
  reviews?: number;
  type?: string;
  types?: string[];
  address?: string;
  phone?: string;
  website?: string;
  hours?: string;
  open_state?: string;
  description?: string;
  user_review?: string;
  price?: string;
  reviews_link?: string;
  photos_link?: string;
  operating_hours?: Record<string, string>;
  service_options?: Record<string, boolean>;
  order_online?: string;
  extensions?: Array<Record<string, unknown>>;
}

// Simplified lead for the dashboard
export interface Lead {
  title: string;
  address: string;
  phone?: string;
  website?: string;
  mapsLink?: string;
  socialLinks?: string[];
  rating?: number;
  reviews?: number;
  type?: string;
  placeId?: string;
  description?: string;
  userReview?: string;
  price?: string;
  hours?: string;
  openState?: string;
  operatingHours?: Record<string, string>;
  reviewsLink?: string;
  photosLink?: string;
  serviceOptions?: Record<string, boolean>;
  orderOnline?: string;
  highlights?: string[];
  popularFor?: string[];
  offerings?: string[];
  atmosphere?: string[];
}

const SOCIAL_DOMAINS = [
  "instagram.com",
  "facebook.com",
  "twitter.com",
  "x.com",
  "tiktok.com",
  "linkedin.com",
  "youtube.com",
];

export function isSocialOnlyWebsite(url: string | undefined): boolean {
  if (!url || typeof url !== "string") return false;
  try {
    const host = new URL(url).hostname.toLowerCase();
    return SOCIAL_DOMAINS.some((d) => host === d || host.endsWith(`.${d}`));
  } catch {
    return false;
  }
}

export function hasNoProperWebsite(result: LocalResult): boolean {
  const website = result.website;
  if (!website || website.trim() === "") return true;
  return isSocialOnlyWebsite(website);
}

export function hasProperWebsite(result: LocalResult): boolean {
  return !hasNoProperWebsite(result);
}

export function getMapsLink(result: LocalResult): string | undefined {
  const placeId = result.place_id;
  const { latitude, longitude } = result.gps_coordinates ?? {};
  const titleOrAddress = result.title ?? result.address ?? "";

  // Google Maps requires `query`; `query_place_id` pins the exact place
  const base = "https://www.google.com/maps/search/?api=1";
  if (placeId && titleOrAddress) {
    return `${base}&query=${encodeURIComponent(titleOrAddress)}&query_place_id=${encodeURIComponent(placeId)}`;
  }
  if (placeId) {
    return `${base}&query=place_id:${encodeURIComponent(placeId)}`;
  }
  if (latitude != null && longitude != null) {
    return `${base}&query=${latitude},${longitude}`;
  }
  if (titleOrAddress) {
    return `${base}&query=${encodeURIComponent(titleOrAddress)}`;
  }
  return undefined;
}

export function getSocialLinks(result: LocalResult): string[] {
  const website = result.website;
  if (!website || typeof website !== "string") return [];
  return isSocialOnlyWebsite(website) ? [website] : [];
}

function getExtensionsStrings(
  extensions: Array<Record<string, unknown>> | undefined,
  keys: string[]
): string[] {
  if (!extensions?.length) return [];
  const out: string[] = [];
  for (const ext of extensions) {
    for (const key of keys) {
      const val = ext[key];
      if (Array.isArray(val)) out.push(...val.map(String));
    }
  }
  return out;
}

export function extractLeadDetails(result: LocalResult): Partial<Lead> {
  const socialLinks = getSocialLinks(result);
  const highlights = getExtensionsStrings(result.extensions, ["highlights"]);
  const popularFor = getExtensionsStrings(result.extensions, ["popular_for"]);
  const offerings = getExtensionsStrings(result.extensions, ["offerings"]);
  const atmosphere = getExtensionsStrings(result.extensions, ["atmosphere"]);

  return {
    mapsLink: getMapsLink(result),
    socialLinks: socialLinks.length ? socialLinks : undefined,
    description: result.description,
    userReview: result.user_review,
    price: result.price,
    hours: result.hours,
    openState: result.open_state,
    operatingHours: result.operating_hours,
    reviewsLink: result.reviews_link,
    photosLink: result.photos_link,
    serviceOptions: result.service_options,
    orderOnline: result.order_online,
    highlights: highlights.length ? highlights : undefined,
    popularFor: popularFor.length ? popularFor : undefined,
    offerings: offerings.length ? offerings : undefined,
    atmosphere: atmosphere.length ? atmosphere : undefined,
  };
}
