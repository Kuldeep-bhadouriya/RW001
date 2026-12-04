"use client";

import { CATEGORY_MARKER_STYLES } from "@/lib/map/marker-styles";
import type { PlaceCategory } from "@/types/place";

const CATEGORY_ENTRIES = Object.entries(CATEGORY_MARKER_STYLES) as Array<
  [PlaceCategory, (typeof CATEGORY_MARKER_STYLES)[PlaceCategory]]
>;

interface MapFilterBarProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  selectedCategory: PlaceCategory | null;
  onCategoryChange: (category: PlaceCategory | null) => void;
  onClearFilters: () => void;
  totalCount: number;
  filteredCount: number;
  isLoading?: boolean;
  categoryCounts?: Partial<Record<PlaceCategory, number>>;
}

export function MapFilterBar({
  searchQuery,
  onSearchChange,
  selectedCategory,
  onCategoryChange,
  onClearFilters,
  totalCount,
  filteredCount,
  isLoading = false,
  categoryCounts,
}: MapFilterBarProps) {
  const hasActiveFilters =
    searchQuery.trim().length > 0 || selectedCategory !== null;

  return (
    <section
      aria-label="Search and filter places"
      className="mb-4 space-y-3 rounded-2xl border border-zinc-200 bg-white p-3.5 shadow-xs sm:p-4 dark:border-zinc-800 dark:bg-zinc-900"
    >
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <svg
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-zinc-400"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.3-4.3" />
          </svg>
          <input
            type="text"
            role="searchbox"
            inputMode="search"
            value={searchQuery}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Search Gwalior places by name..."
            aria-label="Search places by name"
            className="w-full rounded-xl border border-zinc-200 bg-zinc-50 py-2 pr-9 pl-9 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-amber-500 focus:bg-white focus:outline-none dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-amber-400 dark:focus:bg-zinc-900"
          />
          {searchQuery.length > 0 && (
            <button
              type="button"
              onClick={() => onSearchChange("")}
              aria-label="Clear search query"
              className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-md p-1 text-zinc-400 transition-colors hover:bg-zinc-200/60 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
            >
              <svg
                className="h-3.5 w-3.5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M18 6 6 18M6 6l12 12" />
              </svg>
            </button>
          )}
        </div>

        <div className="flex items-center justify-between gap-3 sm:justify-end">
          <p
            aria-live="polite"
            className="text-xs font-medium text-zinc-500 dark:text-zinc-400"
          >
            {isLoading
              ? "Loading places…"
              : `Showing ${filteredCount} of ${totalCount} ${
                  totalCount === 1 ? "place" : "places"
                }`}
          </p>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={onClearFilters}
              className="shrink-0 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-200 dark:hover:bg-zinc-800"
            >
              Clear filters
            </button>
          )}
        </div>
      </div>

      <div
        role="group"
        aria-label="Filter by category"
        className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:flex-wrap sm:pb-0"
      >
        <button
          type="button"
          onClick={() => onCategoryChange(null)}
          aria-pressed={selectedCategory === null}
          className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium transition-colors ${
            selectedCategory === null
              ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950"
              : "border border-zinc-200 bg-zinc-50 text-zinc-700 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300 dark:hover:bg-zinc-800"
          }`}
        >
          All
        </button>

        {CATEGORY_ENTRIES.map(([category, style]) => {
          const isSelected = selectedCategory === category;
          const count = categoryCounts?.[category] ?? 0;

          return (
            <button
              key={category}
              type="button"
              onClick={() =>
                onCategoryChange(isSelected ? null : category)
              }
              aria-pressed={isSelected}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                isSelected
                  ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950"
                  : "border border-zinc-200 bg-zinc-50 text-zinc-700 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300 dark:hover:bg-zinc-800"
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${style.bgClass}`}
                aria-hidden="true"
              />
              <span>{style.label}</span>
              {!isLoading && (
                <span
                  className={
                    isSelected
                      ? "text-zinc-300 dark:text-zinc-600"
                      : "text-zinc-400 dark:text-zinc-500"
                  }
                >
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </section>
  );
}
