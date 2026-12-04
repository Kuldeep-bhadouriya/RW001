"use client";

import { useCallback, useId, useMemo, useState } from "react";
import { hasValidCoordinates } from "@/lib/places/distance";
import { formatCoordinates } from "@/lib/places/formatters";
import type { MapPlace } from "@/types/place";
import type { StartingLocation } from "@/types/planner";

interface StartingLocationSelectorProps {
  kicker?: string;
  cityPlaces: MapPlace[];
  value: StartingLocation | null;
  onChange: (nextLocation: StartingLocation | null) => void;
}

/**
 * Lets users pick a Gwalior landmark or explicitly request browser geolocation
 * as an optional starting point for distance-based ranking.
 */
export function StartingLocationSelector({
  kicker = "04 / Starting Point",
  cityPlaces,
  value,
  onChange,
}: StartingLocationSelectorProps) {
  const headingId = useId();
  const selectId = useId();
  const [isLocating, setIsLocating] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);

  const validCityPlaces = useMemo(
    () => cityPlaces.filter((place) => hasValidCoordinates(place)),
    [cityPlaces]
  );

  const selectedPlaceSlug = useMemo(() => {
    if (!value || value.source !== "place") return "";
    const match = validCityPlaces.find(
      (place) =>
        place.name === value.label &&
        place.latitude === value.latitude &&
        place.longitude === value.longitude
    );
    return match?.id ?? "";
  }, [validCityPlaces, value]);

  const handleSelectPlace = useCallback(
    (placeId: string) => {
      setLocationError(null);
      if (!placeId) {
        onChange(null);
        return;
      }

      const place = validCityPlaces.find((item) => item.id === placeId);
      if (!place) {
        onChange(null);
        return;
      }

      onChange({
        label: place.name,
        latitude: place.latitude,
        longitude: place.longitude,
        source: "place",
      });
    },
    [onChange, validCityPlaces]
  );

  const handleUseBrowserLocation = useCallback(() => {
    setLocationError(null);

    if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
      setLocationError(
        "Browser location is not supported here. Choose a Gwalior landmark instead."
      );
      return;
    }

    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setIsLocating(false);
        const coords = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        };

        if (!hasValidCoordinates(coords)) {
          setLocationError(
            "Received invalid coordinates from your browser. Choose a Gwalior landmark instead."
          );
          return;
        }

        onChange({
          label: "Current location",
          latitude: coords.latitude,
          longitude: coords.longitude,
          source: "browser",
        });
      },
      (error) => {
        setIsLocating(false);
        if (error.code === error.PERMISSION_DENIED) {
          setLocationError(
            "Location permission was not granted. You can select a Gwalior landmark above instead."
          );
        } else if (error.code === error.TIMEOUT) {
          setLocationError(
            "Location request timed out. Try again or select a Gwalior landmark."
          );
        } else {
          setLocationError(
            "Unable to determine your current location. Select a Gwalior landmark instead."
          );
        }
      },
      {
        enableHighAccuracy: false,
        timeout: 8000,
        maximumAge: 60000,
      }
    );
  }, [onChange]);

  const hasValidValueCoords = hasValidCoordinates(value);

  return (
    <section
      aria-labelledby={headingId}
      className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs sm:p-6 dark:border-zinc-800 dark:bg-zinc-900"
    >
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400">
            {kicker}
          </p>
          <h2
            id={headingId}
            className="text-lg font-semibold tracking-tight text-zinc-900 dark:text-zinc-50"
          >
            Where are you starting from?
          </h2>
          <p className="text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
            Optional. Pick a Gwalior landmark or share your browser location to
            rank nearby stops.
          </p>
        </div>

        <span
          className={`inline-flex w-fit shrink-0 items-center rounded-full px-2.5 py-1 text-xs font-medium ${
            value
              ? "border border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/50 dark:text-amber-300"
              : "border border-zinc-200 bg-zinc-50 text-zinc-500 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-400"
          }`}
        >
          {value ? value.label : "Optional"}
        </span>
      </div>

      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="flex-1 space-y-1.5">
          <label
            htmlFor={selectId}
            className="block text-xs font-medium text-zinc-600 dark:text-zinc-400"
          >
            Select a Gwalior starting point
          </label>
          <select
            id={selectId}
            value={selectedPlaceSlug}
            onChange={(event) => handleSelectPlace(event.target.value)}
            className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-sm text-zinc-900 focus:border-amber-500 focus:bg-white focus:outline-none dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100 dark:focus:border-amber-400 dark:focus:bg-zinc-900"
          >
            <option value="">Anywhere in Gwalior (no starting point)</option>
            {validCityPlaces.map((place) => (
              <option key={place.id} value={place.id}>
                {place.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleUseBrowserLocation}
            disabled={isLocating}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-zinc-200 bg-zinc-50 px-4 py-2.5 text-sm font-medium text-zinc-800 transition-colors hover:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:hover:bg-zinc-800"
          >
            <svg
              className="h-4 w-4 text-amber-600 dark:text-amber-400"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="3" />
              <path d="M12 2v3m0 14v3M2 12h3m14 0h3" />
            </svg>
            <span>
              {isLocating ? "Detecting location…" : "Use my current location"}
            </span>
          </button>

          {value && (
            <button
              type="button"
              onClick={() => {
                setLocationError(null);
                onChange(null);
              }}
              className="rounded-xl border border-zinc-200 bg-white px-3.5 py-2.5 text-sm font-medium text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-900 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {value && (
        <div className="mt-3 rounded-xl border border-zinc-200/80 bg-zinc-50 px-3.5 py-2.5 text-xs text-zinc-600 dark:border-zinc-800/80 dark:bg-zinc-950 dark:text-zinc-400">
          {hasValidValueCoords ? (
            <span>
              Starting from{" "}
              <strong className="font-semibold text-zinc-900 dark:text-zinc-100">
                {value.label}
              </strong>{" "}
              <span className="font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
                ({formatCoordinates(value.latitude!, value.longitude!)})
              </span>
            </span>
          ) : (
            <span>
              Coordinates are missing for this starting location; approximate
              distances will be omitted.
            </span>
          )}
        </div>
      )}

      {locationError && (
        <p
          role="alert"
          className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200"
        >
          {locationError}
        </p>
      )}
    </section>
  );
}
