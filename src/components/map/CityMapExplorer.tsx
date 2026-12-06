"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { CityMap } from "@/components/map/CityMap";
import { MapFilterBar } from "@/components/map/MapFilterBar";
import { fetchMapPlaces } from "@/lib/places/client";
import { hasActiveDiscount } from "@/lib/places/discounts";
import type { MapPlace, PlaceCategory } from "@/types/place";

interface CityMapExplorerProps {
  citySlug?: string;
}

export function CityMapExplorer({
  citySlug = "gwalior",
}: CityMapExplorerProps) {
  const [places, setPlaces] = useState<MapPlace[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] =
    useState<PlaceCategory | null>(null);
  const [discountsOnly, setDiscountsOnly] = useState(false);

  const loadPlaces = useCallback(
    async (signal?: AbortSignal) => {
      setIsLoading(true);
      setError(null);

      try {
        const nextPlaces = await fetchMapPlaces(citySlug, signal);
        if (!signal?.aborted) {
          setPlaces(nextPlaces);
        }
      } catch (err) {
        if (signal?.aborted) return;
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load places right now."
        );
      } finally {
        if (!signal?.aborted) {
          setIsLoading(false);
        }
      }
    },
    [citySlug]
  );

  useEffect(() => {
    const controller = new AbortController();
    queueMicrotask(() => {
      void loadPlaces(controller.signal);
    });

    const handleFocus = () => {
      void loadPlaces();
    };
    window.addEventListener("focus", handleFocus);

    return () => {
      controller.abort();
      window.removeEventListener("focus", handleFocus);
    };
  }, [loadPlaces]);

  const categoryCounts = useMemo(() => {
    const counts: Partial<Record<PlaceCategory, number>> = {};
    for (const place of places) {
      counts[place.category] = (counts[place.category] ?? 0) + 1;
    }
    return counts;
  }, [places]);

  const discountCount = useMemo(
    () => places.filter((place) => hasActiveDiscount(place)).length,
    [places]
  );

  const filteredPlaces = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();

    return places.filter((place) => {
      const matchesCategory =
        selectedCategory === null || place.category === selectedCategory;
      const matchesDiscount = !discountsOnly || hasActiveDiscount(place);
      const matchesName =
        normalizedQuery.length === 0 ||
        place.name.toLowerCase().includes(normalizedQuery);
      return matchesCategory && matchesDiscount && matchesName;
    });
  }, [discountsOnly, places, searchQuery, selectedCategory]);

  const handleClearFilters = useCallback(() => {
    setSearchQuery("");
    setSelectedCategory(null);
    setDiscountsOnly(false);
  }, []);

  const hasActiveFilters =
    searchQuery.trim().length > 0 ||
    selectedCategory !== null ||
    discountsOnly;

  const emptyStateNode =
    hasActiveFilters && places.length > 0 ? (
      <div
        role="status"
        className="flex items-center gap-2.5 rounded-xl border border-zinc-200 bg-white/95 px-3.5 py-2 text-xs text-zinc-700 shadow-sm backdrop-blur-xs dark:border-zinc-800 dark:bg-zinc-950/95 dark:text-zinc-300"
      >
        <span>No places match your filters.</span>
        <button
          type="button"
          onClick={handleClearFilters}
          className="shrink-0 rounded-md bg-zinc-900 px-2.5 py-1 font-medium text-white transition-colors hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-zinc-200"
        >
          Clear filters
        </button>
      </div>
    ) : undefined;

  return (
    <div className="flex flex-1 flex-col">
      <MapFilterBar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        selectedCategory={selectedCategory}
        onCategoryChange={setSelectedCategory}
        discountsOnly={discountsOnly}
        onDiscountsOnlyChange={setDiscountsOnly}
        discountCount={discountCount}
        onClearFilters={handleClearFilters}
        totalCount={places.length}
        filteredCount={filteredPlaces.length}
        isLoading={isLoading}
        categoryCounts={categoryCounts}
      />

      <CityMap
        citySlug={citySlug}
        places={filteredPlaces}
        isLoading={isLoading}
        error={error}
        onRetry={() => void loadPlaces()}
        emptyState={emptyStateNode}
      />
    </div>
  );
}
