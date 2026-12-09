import React, { useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { ArrowDownUp, MapPin, SearchX, RefreshCw } from "lucide-react";
import { Chips, ListingCard, CardSkeleton, EmptyState, StaysComingSoon } from "@/components/ui";

const SORTS = [
  { value: "", label: "Recommended" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
];

const effectivePrice = (x) => Number(x.price || 0) * (1 - Number(x.discount_percent || 0) / 100);

/**
 * Filter bar (optional budget chips, sort) + results grid. Everything is in Jawai.
 * Filters live in the URL (?budget=&sort=) so links and back/forward work.
 */
export default function ListingExplorer({ type, items, loading, error, onRetry, budgets }) {
  const [params, setParams] = useSearchParams();
  const budget = params.get("budget") || "";
  const sort = params.get("sort") || "";

  const setParam = (key, value) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  };

  const results = useMemo(() => {
    let r = items;
    if (budgets && budget) {
      const b = budgets.find((o) => o.value === budget);
      if (b) r = r.filter((x) => effectivePrice(x) >= b.min && effectivePrice(x) < b.max);
    }
    if (sort === "price-asc") r = [...r].sort((a, b) => effectivePrice(a) - effectivePrice(b));
    if (sort === "price-desc") r = [...r].sort((a, b) => effectivePrice(b) - effectivePrice(a));
    return r;
  }, [items, budget, sort, budgets]);

  const label = type === "safari" ? "safari" : "stay";

  // No stays listed yet: skip the filters and say how to book one anyway.
  if (type === "hotel" && !loading && !error && items.length === 0) return <StaysComingSoon headingLevel="h2" />;

  return (
    <>
      <h2 className="sr-only">{type === "safari" ? "All safaris in Jawai" : "All stays in Jawai"}</h2>
      <div className="sticky top-16 z-30 -mx-4 mb-6 border-b border-sand-200/80 bg-sand-50/90 px-4 py-3 backdrop-blur-md md:mx-0 md:rounded-2xl md:border md:px-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="flex items-center justify-between gap-2 lg:order-last lg:ml-auto">
            <p className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-dusk-900 px-4 py-2.5 text-sm font-semibold text-white shadow-md lg:hidden">
              <MapPin size={15} className="text-saffron-400" /> Jawai, Rajasthan
            </p>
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
          <p className="hidden shrink-0 items-center gap-1.5 rounded-full bg-dusk-900 px-4 py-2.5 text-sm font-semibold text-white shadow-md lg:inline-flex">
            <MapPin size={15} className="text-saffron-400" /> Jawai, Rajasthan
          </p>
          {budgets && (
            <div className="min-w-0">
              <Chips label="Budget" options={budgets} value={budget} onChange={(v) => setParam("budget", v)} />
            </div>
          )}
        </div>
      </div>

      {!loading && !error && (
        <p className="mb-4 text-sm text-stone-500" aria-live="polite">
          {results.length} {label}{results.length === 1 ? "" : "s"} found
        </p>
      )}

      {loading ? (
        <div className="ju-noscroll -mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-4 sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-5 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-3">
          {[1, 2, 3].map((i) => <CardSkeleton key={i} />)}
        </div>
      ) : error ? (
        <EmptyState icon={RefreshCw} title="We couldn't load this right now" text="Please check your connection and try again.">
          <button onClick={onRetry} className="rounded-2xl bg-dusk-900 px-6 py-3 font-semibold text-white">Try again</button>
        </EmptyState>
      ) : results.length === 0 ? (
        <EmptyState icon={SearchX} title={`No ${label}s match`} text="Try another budget, or ask us and we'll find one for you.">
          <button onClick={() => setParams(new URLSearchParams(), { replace: true })} className="rounded-2xl bg-dusk-900 px-6 py-3 font-semibold text-white">
            Clear filters
          </button>
        </EmptyState>
      ) : (
        <>
          {/* Phones: one row you swipe through. Tablet and up: a grid. */}
          <div className="ju-noscroll -mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-4 sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-5 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-3">
            {results.map((x, i) => (
              <ListingCard key={x.id} item={x} type={type} priority={i === 0} />
            ))}
          </div>
          {results.length > 1 && (
            <p className="mt-1 text-center text-xs font-semibold text-stone-500 sm:hidden" aria-hidden="true">
              Swipe to see all {results.length} {label}s →
            </p>
          )}
        </>
      )}
    </>
  );
}
