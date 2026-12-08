import React, { useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { ArrowDownUp, MapPin, SearchX, RefreshCw } from "lucide-react";
import { Chips, ListingCard, CardSkeleton, EmptyState } from "@/components/ui";

const SORTS = [
  { value: "", label: "Recommended" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
];

const effectivePrice = (x) => Number(x.price || 0) * (1 - Number(x.discount_percent || 0) / 100);

/**
 * Filter bar (destination chips, optional budget chips, sort) + results grid.
 * Filters live in the URL (?city=&budget=&sort=) so links and back/forward work.
 */
export default function ListingExplorer({ type, items, cities, loading, error, onRetry, budgets }) {
  const [params, setParams] = useSearchParams();
  const city = params.get("city") || "";
  const budget = params.get("budget") || "";
  const sort = params.get("sort") || "";

  const setParam = (key, value) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  };

  const cityOptions = useMemo(() => {
    const counts = items.reduce((m, x) => ((m[x.city_slug] = (m[x.city_slug] || 0) + 1), m), {});
    const known = cities.filter((c) => counts[c.slug]);
    const opts = [{ value: "", label: "All", count: items.length, icon: MapPin }];
    known.forEach((c) => opts.push({ value: c.slug, label: c.name, count: counts[c.slug] }));
    if (city && !opts.some((o) => o.value === city)) opts.push({ value: city, label: city, count: 0 });
    return opts;
  }, [items, cities, city]);

  const results = useMemo(() => {
    let r = items.filter((x) => !city || x.city_slug === city);
    if (budgets && budget) {
      const b = budgets.find((o) => o.value === budget);
      if (b) r = r.filter((x) => effectivePrice(x) >= b.min && effectivePrice(x) < b.max);
    }
    if (sort === "price-asc") r = [...r].sort((a, b) => effectivePrice(a) - effectivePrice(b));
    if (sort === "price-desc") r = [...r].sort((a, b) => effectivePrice(b) - effectivePrice(a));
    return r;
  }, [items, city, budget, sort, budgets]);

  const label = type === "safari" ? "safari" : "stay";

  return (
    <>
      <div className="sticky top-16 z-30 -mx-4 mb-6 border-b border-sand-200/80 bg-sand-50/90 px-4 py-3 backdrop-blur-md md:mx-0 md:rounded-2xl md:border md:px-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <Chips label="Destination" options={cityOptions} value={city} onChange={(v) => setParam("city", v)} />
          <div className="flex items-center gap-2">
            {budgets && (
              <div className="ju-noscroll flex-1 overflow-x-auto">
                <Chips label="Budget" options={budgets} value={budget} onChange={(v) => setParam("budget", v)} />
              </div>
            )}
            <label className="relative shrink-0">
              <span className="sr-only">Sort</span>
              <ArrowDownUp size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-stone-500" />
              <select
                value={sort}
                onChange={(e) => setParam("sort", e.target.value)}
                className="h-11 appearance-none rounded-full bg-white pl-9 pr-4 text-sm font-semibold text-stone-700 ring-1 ring-stone-200 outline-none focus:ring-saffron-400"
              >
                {SORTS.map((s) => (
                  <option key={s.value} value={s.value}>{s.label}</option>
                ))}
              </select>
            </label>
          </div>
        </div>
      </div>

      {!loading && !error && (
        <p className="mb-4 text-sm text-stone-500" aria-live="polite">
          {results.length} {label}{results.length === 1 ? "" : "s"} found
        </p>
      )}

      {loading ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => <CardSkeleton key={i} layout="grid" />)}
        </div>
      ) : error ? (
        <EmptyState icon={RefreshCw} title="We couldn't load this right now" text="Please check your connection and try again.">
          <button onClick={onRetry} className="rounded-2xl bg-dusk-900 px-6 py-3 font-semibold text-white">Try again</button>
        </EmptyState>
      ) : results.length === 0 ? (
        <EmptyState icon={SearchX} title={`No ${label}s match`} text="Try another destination or budget — or ask us and we'll find one for you.">
          <button onClick={() => setParams(new URLSearchParams(), { replace: true })} className="rounded-2xl bg-dusk-900 px-6 py-3 font-semibold text-white">
            Clear filters
          </button>
        </EmptyState>
      ) : (
        <div className="ju-stagger grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {results.map((x) => (
            <ListingCard key={x.id} item={x} type={type} layout="grid" />
          ))}
        </div>
      )}
    </>
  );
}
