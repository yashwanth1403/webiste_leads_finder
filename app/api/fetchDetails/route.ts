import { NextResponse } from "next/server";
import {
  extractLeadDetails,
  hasNoProperWebsite,
  hasProperWebsite,
  type LocalResult,
  type Lead,
} from "@/lib/types";

interface SerpApiResponse {
  local_results?: LocalResult[];
  error?: string;
}

export async function POST(request: Request) {
  const apiKey = process.env.SERPAPI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "SERPAPI_API_KEY is not configured" },
      { status: 500 }
    );
  }

  let body: {
    q?: string;
    ll?: string;
    location?: string;
    type?: string;
    start?: number;
    filter?: "no_website" | "with_website";
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON body" },
      { status: 400 }
    );
  }

  const q = body.q?.trim();
  if (!q) {
    return NextResponse.json(
      { error: "Query (q) is required" },
      { status: 400 }
    );
  }

  const params = new URLSearchParams({
    engine: "google_maps",
    api_key: apiKey,
    q,
    google_domain: "google.com",
    hl: "en",
  });

  if (body.ll) params.set("ll", body.ll);
  if (body.location) params.set("location", body.location);
  if (body.type) params.set("type", body.type);
  if (body.start != null) params.set("start", String(body.start));

  const url = `https://serpapi.com/search.json?${params.toString()}`;

  try {
    const res = await fetch(url);
    const data: SerpApiResponse = await res.json();

    if (!res.ok) {
      return NextResponse.json(
        { error: data.error ?? "SerpAPI request failed" },
        { status: res.status }
      );
    }

    const localResults = data.local_results ?? [];
    const filter = body.filter ?? "no_website";
    const predicate = filter === "with_website" ? hasProperWebsite : hasNoProperWebsite;
    const leads: Lead[] = localResults
      .filter(predicate)
      .map((r) => ({
        title: r.title ?? "Untitled",
        address: r.address ?? "",
        phone: r.phone,
        website: r.website,
        rating: r.rating,
        reviews: r.reviews,
        type: r.type,
        placeId: r.place_id,
        ...extractLeadDetails(r),
      }));

    return NextResponse.json({ leads });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to fetch from SerpAPI" },
      { status: 500 }
    );
  }
}
