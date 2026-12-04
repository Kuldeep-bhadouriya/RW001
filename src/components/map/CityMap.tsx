"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  Map as MapLibreMap,
  Marker,
  NavigationControl,
  ScaleControl,
  setWorkerUrl,
  type ErrorEvent,
} from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { PlaceDetails } from "@/components/places/PlaceDetails";
import { GWALIOR_MAP_DEFAULTS } from "@/lib/map/constants";
import { getCategoryMarkerStyle } from "@/lib/map/marker-styles";
import { fetchMapPlaces } from "@/lib/places/client";
import type {
  MapPlace,
  PlaceDetails as PlaceDetailsData,
} from "@/types/place";

interface CityMapProps {
  citySlug?: string;
  /** Optional externally-managed places; if omitted, places are fetched from /api/places. */
  places?: MapPlace[];
  isLoading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  emptyState?: ReactNode;
  onPlaceSelect?: (place: MapPlace) => void;
}

interface MarkerEntry {
  marker: Marker;
  container: HTMLDivElement;
  button: HTMLButtonElement;
  place: MapPlace;
}

const BASE_MARKER_CLASSES =
  "flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border-2 border-white text-white shadow-md transition-transform hover:scale-110 focus:outline-none";

function applyMarkerElement(
  button: HTMLButtonElement,
  place: MapPlace,
  isSelected: boolean
) {
  const style = getCategoryMarkerStyle(place.category);
  button.className = `${BASE_MARKER_CLASSES} ${style.bgClass} ${
    isSelected ? `scale-125 ring-4 ${style.ringClass}` : ""
  }`;
  button.setAttribute("aria-label", `${place.name} (${style.label})`);
  button.setAttribute("aria-pressed", String(isSelected));
  button.title = place.name;

  if (button.dataset.category !== place.category) {
    button.dataset.category = place.category;
    button.innerHTML = `<svg class="h-4 w-4 pointer-events-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${style.iconPaths}</svg>`;
  }
}

export function CityMap({
  citySlug = "gwalior",
  places: placesProp,
  isLoading: isLoadingProp,
  error: errorProp,
  onRetry: onRetryProp,
  emptyState,
  onPlaceSelect,
}: CityMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const markersRef = useRef<globalThis.Map<string, MarkerEntry>>(
    new globalThis.Map()
  );
  const onPlaceSelectRef = useRef(onPlaceSelect);

  const [isMapLoaded, setIsMapLoaded] = useState(false);
  const [mapError, setMapError] = useState<string | null>(null);

  const [fetchedPlaces, setFetchedPlaces] = useState<MapPlace[]>([]);
  const [isPlacesLoading, setIsPlacesLoading] = useState(
    placesProp === undefined
  );
  const [placesError, setPlacesError] = useState<string | null>(null);
  const [selectedPlaceId, setSelectedPlaceId] = useState<string | null>(null);

  const [placeDetails, setPlaceDetails] = useState<PlaceDetailsData | null>(
    null
  );
  const [isDetailsLoading, setIsDetailsLoading] = useState(false);
  const [detailsError, setDetailsError] = useState<string | null>(null);

  useEffect(() => {
    onPlaceSelectRef.current = onPlaceSelect;
  }, [onPlaceSelect]);

  const activePlaces = placesProp ?? fetchedPlaces;
  const effectivePlacesLoading = isLoadingProp ?? isPlacesLoading;
  const effectivePlacesError =
    errorProp !== undefined ? errorProp : placesError;

  const selectedPlace = useMemo(
    () => activePlaces.find((p) => p.id === selectedPlaceId) ?? null,
    [activePlaces, selectedPlaceId]
  );

  const handleCloseDetails = useCallback(() => {
    setSelectedPlaceId(null);
    setPlaceDetails(null);
    setDetailsError(null);
    setIsDetailsLoading(false);
  }, []);

  const loadPlaces = useCallback(
    async (signal?: AbortSignal) => {
      if (placesProp !== undefined) return;

      setIsPlacesLoading(true);
      setPlacesError(null);

      try {
        const places = await fetchMapPlaces(citySlug, signal);
        if (!signal?.aborted) {
          setFetchedPlaces(places);
        }
      } catch (error) {
        if (signal?.aborted) return;
        setPlacesError(
          error instanceof Error
            ? error.message
            : "Unable to load places right now."
        );
      } finally {
        if (!signal?.aborted) {
          setIsPlacesLoading(false);
        }
      }
    },
    [citySlug, placesProp]
  );

  const handleRetryPlaces = useCallback(() => {
    if (onRetryProp) {
      onRetryProp();
    } else {
      void loadPlaces();
    }
  }, [loadPlaces, onRetryProp]);

  const loadPlaceDetails = useCallback(
    async (placeId: string, signal?: AbortSignal) => {
      setIsDetailsLoading(true);
      setDetailsError(null);

      try {
        const response = await fetch(
          `/api/places/${encodeURIComponent(placeId)}`,
          {
            cache: "no-store",
            signal,
          }
        );

        const payload = (await response.json().catch(() => null)) as {
          place?: PlaceDetailsData;
          error?: string;
        } | null;

        if (!response.ok || !payload?.place) {
          throw new Error(
            payload?.error ?? "Unable to load place details right now."
          );
        }

        if (!signal?.aborted) {
          setPlaceDetails(payload.place);
        }
      } catch (error) {
        if (signal?.aborted) return;
        setDetailsError(
          error instanceof Error
            ? error.message
            : "Unable to load place details right now."
        );
      } finally {
        if (!signal?.aborted) {
          setIsDetailsLoading(false);
        }
      }
    },
    []
  );

  // Initialize MapLibre once; never reinitialize when place data changes.
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let map: MapLibreMap | null = null;
    let resizeObserver: ResizeObserver | null = null;
    const markerStore = markersRef.current;

    try {
      setWorkerUrl(`${window.location.origin}/maplibre-gl-worker.js`);

      map = new MapLibreMap({
        container,
        style: GWALIOR_MAP_DEFAULTS.styleUrl,
        center: GWALIOR_MAP_DEFAULTS.center,
        zoom: GWALIOR_MAP_DEFAULTS.zoom,
        minZoom: GWALIOR_MAP_DEFAULTS.minZoom,
        maxZoom: GWALIOR_MAP_DEFAULTS.maxZoom,
        dragPan: true,
        scrollZoom: true,
        touchZoomRotate: true,
        doubleClickZoom: true,
        keyboard: true,
        attributionControl: { compact: true },
      });

      mapRef.current = map;

      map.addControl(
        new NavigationControl({
          showCompass: true,
          showZoom: true,
          visualizePitch: false,
        }),
        "top-right"
      );

      map.addControl(
        new ScaleControl({
          maxWidth: 100,
          unit: "metric",
        }),
        "top-left"
      );

      map.on("load", () => {
        setIsMapLoaded(true);
      });

      map.on("click", () => {
        setSelectedPlaceId(null);
      });

      map.on("error", (event: ErrorEvent) => {
        if (!map?.isStyleLoaded() && event.error) {
          setMapError(
            "Unable to load map tiles right now. Please check your network connection and try again."
          );
        }
      });

      resizeObserver = new ResizeObserver(() => {
        map?.resize();
      });
      resizeObserver.observe(container);
    } catch {
      queueMicrotask(() => {
        setMapError(
          "Interactive map could not initialize. Please ensure WebGL is enabled in your browser."
        );
      });
    }

    return () => {
      markerStore.forEach(({ marker }) => marker.remove());
      markerStore.clear();
      resizeObserver?.disconnect();
      map?.remove();
      mapRef.current = null;
    };
  }, []);

  // Fetch places on mount/city change and refresh on window focus.
  useEffect(() => {
    if (placesProp !== undefined) return;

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
  }, [loadPlaces, placesProp]);

  // Load full place details whenever a marker is selected.
  useEffect(() => {
    if (!selectedPlaceId) {
      return;
    }

    const controller = new AbortController();
    queueMicrotask(() => {
      setPlaceDetails((prev) => (prev?.id === selectedPlaceId ? prev : null));
      void loadPlaceDetails(selectedPlaceId, controller.signal);
    });

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        handleCloseDetails();
      }
    };
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      controller.abort();
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [handleCloseDetails, loadPlaceDetails, selectedPlaceId]);

  // Reconcile markers in place whenever place data changes without recreating the map.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !isMapLoaded) return;

    const markerStore = markersRef.current;
    const nextIds = new Set(activePlaces.map((place) => place.id));

    for (const [id, entry] of markerStore.entries()) {
      if (!nextIds.has(id)) {
        entry.marker.remove();
        markerStore.delete(id);
      }
    }

    for (const place of activePlaces) {
      const existing = markerStore.get(place.id);
      const isSelected = place.id === selectedPlaceId;

      if (existing) {
        if (
          existing.place.latitude !== place.latitude ||
          existing.place.longitude !== place.longitude
        ) {
          existing.marker.setLngLat([place.longitude, place.latitude]);
        }
        existing.place = place;
        existing.container.style.zIndex = isSelected ? "10" : "";
        applyMarkerElement(existing.button, place, isSelected);
        continue;
      }

      const wrapper = document.createElement("div");
      if (isSelected) {
        wrapper.style.zIndex = "10";
      }

      const button = document.createElement("button");
      button.type = "button";
      applyMarkerElement(button, place, isSelected);
      wrapper.appendChild(button);

      const entry: MarkerEntry = {
        marker: new Marker({ element: wrapper, anchor: "center" }),
        container: wrapper,
        button,
        place,
      };

      button.addEventListener("click", (event) => {
        event.stopPropagation();
        const latest = entry.place;
        setSelectedPlaceId(latest.id);
        onPlaceSelectRef.current?.(latest);
        map.easeTo({
          center: [latest.longitude, latest.latitude],
          duration: 350,
        });
      });

      entry.marker.setLngLat([place.longitude, place.latitude]).addTo(map);
      markerStore.set(place.id, entry);
    }
  }, [activePlaces, isMapLoaded, selectedPlaceId]);

  const selectedStyle = selectedPlace
    ? getCategoryMarkerStyle(selectedPlace.category)
    : null;

  return (
    <div className="relative h-[68dvh] min-h-[460px] w-full overflow-hidden rounded-2xl border border-zinc-200 bg-zinc-100 shadow-xs sm:h-[70dvh] sm:min-h-[540px] dark:border-zinc-800 dark:bg-zinc-900">
      <div
        ref={containerRef}
        className="h-full w-full"
        role="region"
        aria-label="Interactive map of Gwalior, Madhya Pradesh"
      />

      {!isMapLoaded && !mapError && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-zinc-100/80 backdrop-blur-xs dark:bg-zinc-900/80">
          <div className="rounded-xl border border-zinc-200 bg-white px-4 py-2.5 text-sm font-medium text-zinc-700 shadow-xs dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300">
            Loading Gwalior map…
          </div>
        </div>
      )}

      {isMapLoaded &&
        !mapError &&
        effectivePlacesLoading &&
        activePlaces.length === 0 && (
          <div
            role="status"
            className="pointer-events-none absolute top-3 left-1/2 z-10 -translate-x-1/2 rounded-full border border-zinc-200 bg-white/95 px-3.5 py-1.5 text-xs font-medium text-zinc-700 shadow-sm backdrop-blur-xs dark:border-zinc-800 dark:bg-zinc-950/95 dark:text-zinc-300"
          >
            Loading places…
          </div>
        )}

      {isMapLoaded && !mapError && effectivePlacesError && (
        <div
          role="alert"
          className="absolute top-3 left-1/2 z-10 flex max-w-[calc(100%-6rem)] -translate-x-1/2 items-center gap-2.5 rounded-xl border border-red-200 bg-white/95 px-3.5 py-2 text-xs text-red-700 shadow-sm backdrop-blur-xs dark:border-red-900/60 dark:bg-zinc-950/95 dark:text-red-300"
        >
          <span className="truncate">{effectivePlacesError}</span>
          <button
            type="button"
            onClick={handleRetryPlaces}
            className="shrink-0 rounded-md bg-red-600 px-2.5 py-1 font-medium text-white transition-colors hover:bg-red-700"
          >
            Retry
          </button>
        </div>
      )}

      {isMapLoaded &&
        !mapError &&
        !effectivePlacesLoading &&
        !effectivePlacesError &&
        activePlaces.length === 0 && (
          <div className="absolute top-3 left-1/2 z-10 max-w-[calc(100%-6rem)] -translate-x-1/2">
            {emptyState ?? (
              <div className="pointer-events-none rounded-full border border-zinc-200 bg-white/95 px-3.5 py-1.5 text-xs font-medium text-zinc-600 shadow-sm backdrop-blur-xs dark:border-zinc-800 dark:bg-zinc-950/95 dark:text-zinc-400">
                No places available yet.
              </div>
            )}
          </div>
        )}

      {selectedPlace && !mapError && (
        <div
          role="dialog"
          aria-label={`Place details for ${selectedPlace.name}`}
          className="absolute inset-x-2 bottom-2 z-20 flex max-h-[68%] flex-col sm:inset-x-auto sm:top-12 sm:bottom-3 sm:left-3 sm:max-h-none sm:w-[360px]"
        >
          {placeDetails && placeDetails.id === selectedPlace.id ? (
            <PlaceDetails
              place={placeDetails}
              onClose={handleCloseDetails}
              className="h-full max-h-full"
            />
          ) : (
            <div className="flex flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white p-4 shadow-lg dark:border-zinc-800 dark:bg-zinc-950">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  {selectedStyle && (
                    <span
                      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${selectedStyle.badgeClass}`}
                    >
                      {selectedStyle.label}
                    </span>
                  )}
                  <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-50">
                    {selectedPlace.name}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={handleCloseDetails}
                  aria-label="Close place details"
                  className="shrink-0 rounded-lg border border-zinc-200 p-1.5 text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-900 dark:border-zinc-800 dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-zinc-100"
                >
                  <svg
                    className="h-4 w-4"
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
              </div>

              {isDetailsLoading && (
                <p className="mt-3 text-sm text-zinc-500 dark:text-zinc-400">
                  Loading place details…
                </p>
              )}

              {detailsError && !isDetailsLoading && (
                <div className="mt-3 space-y-2">
                  <p className="text-sm text-red-600 dark:text-red-400">
                    {detailsError}
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void loadPlaceDetails(selectedPlace.id)}
                      className="rounded-lg bg-zinc-900 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-zinc-200"
                    >
                      Retry
                    </button>
                    <button
                      type="button"
                      onClick={handleCloseDetails}
                      className="rounded-lg border border-zinc-200 px-3 py-1.5 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-100 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-900"
                    >
                      Back to map
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {mapError && (
        <div className="absolute inset-0 flex items-center justify-center bg-zinc-100/95 p-6 text-center dark:bg-zinc-900/95">
          <div className="max-w-md space-y-2 rounded-xl border border-zinc-200 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-950">
            <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              Map unavailable
            </p>
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              {mapError}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
