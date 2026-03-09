"use client";

import { useState } from "react";
import type { Lead } from "@/lib/types";

const PRESETS = [
  { label: "Car dealers", q: "Car dealers" },
  { label: "Coffee shops", q: "Coffee shops" },
  { label: "Restaurants", q: "Restaurants" },
  { label: "Plumbers", q: "Plumbers" },
  { label: "Dentists", q: "Dentists" },
];

export default function Home() {
  const [query, setQuery] = useState("");
  const [location, setLocation] = useState("");
  const [withWebsite, setWithWebsite] = useState(false);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [start, setStart] = useState(0);
  const [hasMore, setHasMore] = useState(false);

  async function search(
    nextStart = 0,
    queryOverride?: string,
    withWebsiteOverride?: boolean,
  ) {
    const q = (queryOverride ?? query).trim();
    if (!q) {
      setError("Enter a search query");
      return;
    }

    const useWithWebsite = withWebsiteOverride ?? withWebsite;

    setLoading(true);
    setError(null);
    if (nextStart === 0) setLeads([]);

    try {
      const baseBody: Record<string, unknown> = {
        q,
        filter: useWithWebsite ? "with_website" : "no_website",
      };
      if (location.trim()) baseBody.location = location.trim();

      const fetches =
        nextStart === 0
          ? [0, 20].map((start) =>
              fetch("/api/fetchDetails", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ ...baseBody, start }),
              }).then((r) => r.json())
            )
          : [
              fetch("/api/fetchDetails", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ ...baseBody, start: nextStart }),
              }).then((r) => r.json()),
            ];

      const results = await Promise.all(fetches);

      const allLeads: Lead[] = [];
      const seenIds = new Set<string>();
      for (const data of results) {
        if (data.error) {
          setError(data.error ?? "Request failed");
          return;
        }
        for (const lead of data.leads ?? []) {
          const id = lead.placeId ?? `${lead.title}-${lead.address}`;
          if (!seenIds.has(id)) {
            seenIds.add(id);
            allLeads.push(lead);
          }
        }
      }

      if (nextStart === 0) {
        setLeads(allLeads);
      } else {
        setLeads((prev) => [...prev, ...allLeads]);
      }
      const lastPageLeads = results[results.length - 1]?.leads ?? [];
      setStart(nextStart === 0 ? 40 : nextStart + 20);
      setHasMore(lastPageLeads.length >= 20);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Network error");
    } finally {
      setLoading(false);
    }
  }

  function loadMore() {
    search(start + 20);
  }

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950">
      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <h1 className="mb-8 text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
          Website Leads Finder
        </h1>

        <form
          className="mb-8 rounded-lg border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900 sm:p-6"
          onSubmit={(e) => {
            e.preventDefault();
            search(0);
          }}
        >
          <div className="mb-4 flex flex-wrap gap-2">
            {PRESETS.map(({ label, q }) => (
              <button
                key={q}
                type="button"
                onClick={() => {
                  setQuery(q);
                  search(0, q);
                }}
                className="rounded-full border border-zinc-300 px-3 py-1.5 text-sm transition hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
              >
                {label}
              </button>
            ))}
          </div>

          <div className="mb-4 flex items-center gap-3">
            <span className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
              Show:
            </span>
            <div
              role="group"
              aria-label="Filter by website"
              className="inline-flex rounded-lg border border-zinc-300 p-0.5 dark:border-zinc-700"
            >
              <button
                type="button"
                onClick={() => {
                  setWithWebsite(false);
                  if (query.trim()) search(0, query.trim(), false);
                }}
                className={`rounded-md px-3 py-1.5 text-sm font-medium transition ${
                  !withWebsite
                    ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
                    : "text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800"
                }`}
              >
                Without website
              </button>
              <button
                type="button"
                onClick={() => {
                  setWithWebsite(true);
                  if (query.trim()) search(0, query.trim(), true);
                }}
                className={`rounded-md px-3 py-1.5 text-sm font-medium transition ${
                  withWebsite
                    ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
                    : "text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800"
                }`}
              >
                With website
              </button>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="query"
                className="mb-1 block text-sm font-medium text-zinc-700 dark:text-zinc-300"
              >
                Search query
              </label>
              <input
                id="query"
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="e.g. Car dealers, Coffee shops"
                className="w-full rounded-md border border-zinc-300 px-3 py-2 text-zinc-900 placeholder-zinc-500 focus:border-zinc-500 focus:outline-none focus:ring-1 focus:ring-zinc-500 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100 dark:placeholder-zinc-500"
              />
            </div>
            <div>
              <label
                htmlFor="location"
                className="mb-1 block text-sm font-medium text-zinc-700 dark:text-zinc-300"
              >
                Location (optional)
              </label>
              <input
                id="location"
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. New York, NY"
                className="w-full rounded-md border border-zinc-300 px-3 py-2 text-zinc-900 placeholder-zinc-500 focus:border-zinc-500 focus:outline-none focus:ring-1 focus:ring-zinc-500 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100 dark:placeholder-zinc-500"
              />
            </div>
          </div>

          <div className="mt-4 flex gap-3">
            <button
              type="submit"
              disabled={loading}
              className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-zinc-800 disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
            >
              {loading ? "Searching…" : "Search"}
            </button>
          </div>
        </form>

        {error && (
          <div className="mb-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-red-800 dark:border-red-900 dark:bg-red-950 dark:text-red-200">
            {error}
          </div>
        )}

        {leads.length > 0 && (
          <section className="rounded-lg border border-zinc-200 bg-white shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
            <div className="border-b border-zinc-200 px-4 py-3 dark:border-zinc-800 sm:px-6">
              <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
                {withWebsite
                  ? `Found ${leads.length} businesses with a proper website`
                  : `Found ${leads.length} leads without a proper website`}
              </p>
            </div>
            <div className="divide-y divide-zinc-200 dark:divide-zinc-800">
              {leads.map((lead, i) => (
                <LeadCard
                  key={lead.placeId ?? `${lead.title}-${lead.address}-${i}`}
                  lead={lead}
                />
              ))}
            </div>
            {hasMore && (
              <div className="border-t border-zinc-200 px-4 py-3 dark:border-zinc-800 sm:px-6">
                <button
                  type="button"
                  onClick={loadMore}
                  disabled={loading}
                  className="text-sm font-medium text-zinc-600 hover:text-zinc-900 disabled:opacity-50 dark:text-zinc-400 dark:hover:text-zinc-100"
                >
                  {loading ? "Loading…" : "Load more"}
                </button>
              </div>
            )}
          </section>
        )}

        {!loading && leads.length === 0 && query && !error && (
          <p className="text-center text-zinc-500 dark:text-zinc-400">
            No leads found. Try a different query or location.
          </p>
        )}

        {!query && !loading && (
          <p className="text-center text-zinc-500 dark:text-zinc-400">
            Enter a search term or click a preset to find businesses.
          </p>
        )}
      </main>
    </div>
  );
}

function LeadCard({ lead }: { lead: Lead }) {
  const hasSocial = lead.socialLinks && lead.socialLinks.length > 0;

  return (
    <div className="px-4 py-4 sm:px-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-start gap-2">
            <h3 className="font-medium text-zinc-900 dark:text-zinc-100">
              {lead.title}
            </h3>
            {lead.type && (
              <span className="rounded bg-zinc-200 px-1.5 py-0.5 text-xs text-zinc-600 dark:bg-zinc-700 dark:text-zinc-400">
                {lead.type}
              </span>
            )}
          </div>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            {lead.address}
          </p>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            {lead.rating != null && (
              <span>
                {lead.rating} ★{" "}
                {lead.reviews != null && `(${lead.reviews} reviews)`}
              </span>
            )}
            {lead.price && <span>{lead.price}</span>}
          </div>

          {/* Action links: Maps, Call, Social */}
          <div className="flex flex-wrap gap-2 pt-1">
            {lead.mapsLink && (
              <a
                href={lead.mapsLink}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-md border border-zinc-300 px-3 py-1.5 text-sm font-medium text-zinc-700 transition hover:bg-zinc-100 dark:border-zinc-600 dark:text-zinc-300 dark:hover:bg-zinc-800"
              >
                View on Maps
              </a>
            )}
            {lead.phone && (
              <a
                href={`tel:${lead.phone.replace(/\D/g, "")}`}
                className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-3 py-1.5 text-sm font-medium text-white transition hover:bg-emerald-700"
              >
                Call
              </a>
            )}
            {hasSocial &&
              lead.socialLinks!.map((url) => (
                <a
                  key={url}
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-md border border-zinc-300 px-3 py-1.5 text-sm font-medium text-zinc-700 transition hover:bg-zinc-100 dark:border-zinc-600 dark:text-zinc-300 dark:hover:bg-zinc-800"
                >
                  {new URL(url).hostname.replace("www.", "")}
                </a>
              ))}
          </div>

          {/* Website (when social-only) */}
          {lead.website && !hasSocial && (
            <p className="text-sm text-zinc-500">
              Website:{" "}
              <a
                href={lead.website}
                target="_blank"
                rel="noopener noreferrer"
                className="text-zinc-600 hover:underline dark:text-zinc-400"
              >
                {lead.website}
              </a>
            </p>
          )}
          {!lead.website && !hasSocial && (
            <p className="text-sm text-zinc-500">No website</p>
          )}

          {/* Hours */}
          {(lead.openState || lead.hours) && (
            <p className="text-sm text-zinc-500">
              {lead.openState ?? lead.hours}
            </p>
          )}

          {/* Description */}
          {lead.description && (
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              {lead.description}
            </p>
          )}

          {/* User review snippet */}
          {lead.userReview && (
            <p className="text-sm italic text-zinc-500 dark:text-zinc-500">
              &ldquo;{lead.userReview}&rdquo;
            </p>
          )}

          {/* Tags: highlights, offerings, atmosphere, popular for */}
          {(lead.highlights?.length ||
            lead.offerings?.length ||
            lead.atmosphere?.length ||
            lead.popularFor?.length) && (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {lead.highlights?.map((h) => (
                <span
                  key={h}
                  className="rounded bg-zinc-100 px-2 py-0.5 text-xs text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400"
                >
                  {h}
                </span>
              ))}
              {lead.offerings?.map((o) => (
                <span
                  key={o}
                  className="rounded bg-blue-50 px-2 py-0.5 text-xs text-blue-700 dark:bg-blue-950 dark:text-blue-300"
                >
                  {o}
                </span>
              ))}
              {lead.atmosphere?.map((a) => (
                <span
                  key={a}
                  className="rounded bg-amber-50 px-2 py-0.5 text-xs text-amber-700 dark:bg-amber-950 dark:text-amber-300"
                >
                  {a}
                </span>
              ))}
              {lead.popularFor?.map((p) => (
                <span
                  key={p}
                  className="rounded bg-emerald-50 px-2 py-0.5 text-xs text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
                >
                  {p}
                </span>
              ))}
            </div>
          )}

          {/* Service options */}
          {lead.serviceOptions &&
            Object.keys(lead.serviceOptions).length > 0 && (
              <p className="text-xs text-zinc-500">
                {Object.entries(lead.serviceOptions)
                  .filter(([, v]) => v)
                  .map(([k]) => k.replace(/_/g, " "))
                  .join(" · ")}
              </p>
            )}

          {/* Extra links: reviews, photos */}
          {(lead.reviewsLink || lead.photosLink) && (
            <div className="flex flex-wrap gap-2 pt-1 text-xs">
              {lead.reviewsLink && (
                <a
                  href={lead.reviewsLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-zinc-500 hover:underline dark:text-zinc-400"
                >
                  SerpAPI reviews
                </a>
              )}
              {lead.photosLink && (
                <a
                  href={lead.photosLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-zinc-500 hover:underline dark:text-zinc-400"
                >
                  SerpAPI photos
                </a>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
