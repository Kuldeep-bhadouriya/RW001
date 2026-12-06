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
import { getDiscountBadgeLabel } from "@/lib/places/discounts";
import { hasValidCoordinates } from "@/lib/places/distance";
import type {
  MapPlace,
  PlaceDetails as PlaceDetailsData,
} from "@/types/place";
import type { StartingLocation } from "@/types/planner";

interface CityMapProps {
  citySlug?: string;
  /** Optional externally-managed places; if omitted, places are fetched from /api/places. */
  places?: MapPlace[];
  isLoading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  emptyState?: ReactNode;
  onPlaceSelect?: (place: MapPlace) => void;
  /** Optional controlled selected place ID (used when synced with external lists). */
  selectedPlaceId?: string | null;
  onSelectedPlaceIdChange?: (placeId: string | null) => void;
  /** Optional 1-based planned stop numbers keyed by place ID to highlight plan stops. */
  plannedPlaceOrder?: Record<string, number>;
  /** Optional starting location pin displayed on the map when valid coordinates exist. */
  startingLocation?: StartingLocation | null;
  /** Optional preloaded details keyed by place ID to render immediately on selection. */
  knownPlaceDetails?: Record<string, PlaceDetailsData>;
  /** Optional renderer for PlaceDetails' `actions` slot for the selected place. */
  renderPlaceActions?: (place: PlaceDetailsData) => ReactNode;
  /** Optional wrapper height/sizing override for the map container. */
  containerClassName?: string;
}

interface MarkerEntry {
  marker: Marker;
  container: HTMLDivElement;
  button: HTMLButtonElement;
  place: MapPlace;
}

const BASE_MARKER_CLASSES =
  "relative flex cursor-pointer items-center justify-center rounded-full border-2 border-white text-white shadow-md transition-transform hover:scale-110 focus:outline-none";

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function applyMarkerElement(
  button: HTMLButtonElement,
  place: MapPlace,
  isSelected: boolean,
  planOrder: number | undefined,
  hasActivePlan: boolean
) {
  const style = getCategoryMarkerStyle(place.category);
  const isInPlan = planOrder !== undefined;
  const discountLabel = getDiscountBadgeLabel(place);
  const hasDiscount = discountLabel !== null;

  const sizeClass = isInPlan
    ? "h-9 w-9"
    : hasActivePlan
      ? hasDiscount
        ? "h-7 w-7 opacity-90 hover:opacity-100"
        : "h-6 w-6 opacity-45 hover:opacity-90"
      : hasDiscount
        ? "h-9 w-9"
        : "h-8 w-8";

  const highlightClass = isSelected
    ? `scale-125 ring-4 ${hasDiscount ? "ring-emerald-300" : style.ringClass}`
    : isInPlan && hasDiscount
      ? "ring-2 ring-emerald-400 shadow-[0_0_14px_rgba(16,185,129,0.7)]"
      : isInPlan
        ? "ring-2 ring-amber-400 shadow-lg"
        : hasDiscount
          ? "ring-2 ring-emerald-400 shadow-[0_0_14px_rgba(16,185,129,0.65)]"
          : "";

  button.className = `${BASE_MARKER_CLASSES} ${sizeClass} ${style.bgClass} ${highlightClass}`;
  const discountAriaSuffix = discountLabel ? ` — ${discountLabel} discount` : "";
  button.setAttribute(
    "aria-label",
    isInPlan
      ? `Stop ${planOrder}: ${place.name} (${style.label})${discountAriaSuffix}`
      : `${place.name} (${style.label})${discountAriaSuffix}`
  );
  button.setAttribute("aria-pressed", String(isSelected));
  button.title = `${isInPlan ? `#${planOrder} ` : ""}${place.name}${
    discountLabel ? ` (${discountLabel})` : ""
  }`;

  const orderKey = isInPlan ? String(planOrder) : "";
  const discountKey = discountLabel ?? "";
  if (
    button.dataset.category !== place.category ||
    button.dataset.planOrder !== orderKey ||
    button.dataset.discountKey !== discountKey
  ) {
    button.dataset.category = place.category;
    button.dataset.planOrder = orderKey;
    button.dataset.discountKey = discountKey;

    const iconSizeClass =
      !isInPlan && hasActivePlan && !hasDiscount ? "h-3 w-3" : "h-4 w-4";
    const discountHalo = hasDiscount
      ? '<span class="discount-marker-halo pointer-events-none absolute -inset-1.5 rounded-full bg-emerald-400/70" aria-hidden="true"></span>'
      : "";
    const orderBadge = isInPlan
      ? `<span class="pointer-events-none absolute -top-1.5 -right-1.5 flex h-4 min-w-4 items-center justify-center rounded-full border border-white bg-zinc-900 px-1 text-[10px] font-bold leading-none text-white shadow-xs">${planOrder}</span>`
      : "";
    const discountBadge = discountLabel
      ? `<span class="pointer-events-none absolute -bottom-2.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border border-white bg-emerald-600 px-1.5 py-0.5 text-[9px] font-extrabold leading-none tracking-tight text-white shadow-sm">${escapeHtml(discountLabel)}</span>`
      : "";

    button.innerHTML = `${discountHalo}<svg class="${iconSizeClass} relative pointer-events-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${style.iconPaths}</svg>${orderBadge}${discountBadge}`;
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
  selectedPlaceId: controlledSelectedPlaceId,
  onSelectedPlaceIdChange,
  plannedPlaceOrder,
  startingLocation,
  knownPlaceDetails,
  renderPlaceActions,
  containerClassName,
}: CityMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const markersRef = useRef<globalThis.Map<string, MarkerEntry>>(
    new globalThis.Map()
  );
  const startMarkerRef = useRef<Marker | null>(null);
  const onPlaceSelectRef = useRef(onPlaceSelect);
  const onSelectedPlaceIdChangeRef = useRef(onSelectedPlaceIdChange);

  const [isMapLoaded, setIsMapLoaded] = useState(false);
  const [mapError, setMapError] = useState<string | null>(null);

  const [fetchedPlaces, setFetchedPlaces] = useState<MapPlace[]>([]);
  const [isPlacesLoading, setIsPlacesLoading] = useState(
    placesProp === undefined
  );
  const [placesError, setPlacesError] = useState<string | null>(null);
  const [internalSelectedPlaceId, setInternalSelectedPlaceId] = useState<
    string | null
  >(null);

  const [placeDetails, setPlaceDetails] = useState<PlaceDetailsData | null>(
    null
  );
  const [isDetailsLoading, setIsDetailsLoading] = useState(false);
  const [detailsError, setDetailsError] = useState<string | null>(null);

  useEffect(() => {
    onPlaceSelectRef.current = onPlaceSelect;
  }, [onPlaceSelect]);

  useEffect(() => {
    onSelectedPlaceIdChangeRef.current = onSelectedPlaceIdChange;
  }, [onSelectedPlaceIdChange]);

  const isControlledSelection = controlledSelectedPlaceId !== undefined;
  const selectedPlaceId = isControlledSelection
    ? controlledSelectedPlaceId
    : internalSelectedPlaceId;

  const setSelectedPlaceId = useCallback(
    (nextId: string | null) => {
      if (!isControlledSelection) {
        setInternalSelectedPlaceId(nextId);
      }
      onSelectedPlaceIdChangeRef.current?.(nextId);
    },
    [isControlledSelection]
  );
  const setSelectedPlaceIdRef = useRef(setSelectedPlaceId);

  useEffect(() => {
    setSelectedPlaceIdRef.current = setSelectedPlaceId;
  }, [setSelectedPlaceId]);

  const activePlaces = placesProp ?? fetchedPlaces;
  const effectivePlacesLoading = isLoadingProp ?? isPlacesLoading;
  const effectivePlacesError =
    errorProp !== undefined ? errorProp : placesError;

  const selectedPlace = useMemo(
    () => activePlaces.find((p) => p.id === selectedPlaceId) ?? null,
    [activePlaces, selectedPlaceId]
  );
  const selectedPlaceRef = useRef<MapPlace | null>(selectedPlace);

  useEffect(() => {
    selectedPlaceRef.current = selectedPlace;
  }, [selectedPlace]);

  const handleCloseDetails = useCallback(() => {
    setSelectedPlaceId(null);
    setPlaceDetails(null);
    setDetailsError(null);
    setIsDetailsLoading(false);
  }, [setSelectedPlaceId]);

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
        setSelectedPlaceIdRef.current(null);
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
      startMarkerRef.current?.remove();
      startMarkerRef.current = null;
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

  // Clear selection if the active filtered places no longer include the selected place.
  useEffect(() => {
    if (
      !effectivePlacesLoading &&
      selectedPlaceId &&
      !activePlaces.some((place) => place.id === selectedPlaceId)
    ) {
      queueMicrotask(() => {
        setSelectedPlaceId(null);
      });
    }
  }, [activePlaces, effectivePlacesLoading, selectedPlaceId, setSelectedPlaceId]);

  // Ease map to the selected place when the selected place ID changes.
  useEffect(() => {
    const map = mapRef.current;
    const target = selectedPlaceRef.current;
    if (!map || !isMapLoaded || !selectedPlaceId || !hasValidCoordinates(target)) {
      return;
    }

    map.easeTo({
      center: [target.longitude, target.latitude],
      duration: 350,
    });
  }, [isMapLoaded, selectedPlaceId]);

  // Load full place details whenever a marker is selected.
  useEffect(() => {
    if (!selectedPlaceId) {
      return;
    }

    const preloaded = knownPlaceDetails?.[selectedPlaceId];
    if (preloaded) {
      queueMicrotask(() => {
        setDetailsError(null);
        setIsDetailsLoading(false);
        setPlaceDetails(preloaded);
      });
    }

    const controller = new AbortController();
    if (!preloaded) {
      queueMicrotask(() => {
        setPlaceDetails((prev) => (prev?.id === selectedPlaceId ? prev : null));
        void loadPlaceDetails(selectedPlaceId, controller.signal);
      });
    }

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
  }, [handleCloseDetails, knownPlaceDetails, loadPlaceDetails, selectedPlaceId]);

  // Reconcile markers in place whenever place data or plan order changes without recreating the map.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !isMapLoaded) return;

    const hasActivePlan = plannedPlaceOrder !== undefined;
    const markerStore = markersRef.current;
    const nextIds = new Set(activePlaces.map((place) => place.id));

    for (const [id, entry] of markerStore.entries()) {
      if (!nextIds.has(id)) {
        entry.marker.remove();
        markerStore.delete(id);
      }
    }

    for (const place of activePlaces) {
      if (!hasValidCoordinates(place)) {
        continue;
      }

      const existing = markerStore.get(place.id);
      const isSelected = place.id === selectedPlaceId;
      const planOrder = plannedPlaceOrder?.[place.id];
      const hasDiscount = getDiscountBadgeLabel(place) !== null;
      const zIndex = isSelected
        ? "30"
        : planOrder !== undefined
          ? "20"
          : hasDiscount
            ? "10"
            : "1";

      if (existing) {
        if (
          existing.place.latitude !== place.latitude ||
          existing.place.longitude !== place.longitude
        ) {
          existing.marker.setLngLat([place.longitude, place.latitude]);
        }
        existing.place = place;
        existing.container.style.zIndex = zIndex;
        applyMarkerElement(
          existing.button,
          place,
          isSelected,
          planOrder,
          hasActivePlan
        );
        continue;
      }

      const wrapper = document.createElement("div");
      wrapper.style.zIndex = zIndex;

      const button = document.createElement("button");
      button.type = "button";
      applyMarkerElement(button, place, isSelected, planOrder, hasActivePlan);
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
      });

      entry.marker.setLngLat([place.longitude, place.latitude]).addTo(map);
      markerStore.set(place.id, entry);
    }
  }, [
    activePlaces,
    isMapLoaded,
    plannedPlaceOrder,
    selectedPlaceId,
    setSelectedPlaceId,
  ]);

  // Display or clear the optional starting-location pin without affecting place markers.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !isMapLoaded) return;

    if (!hasValidCoordinates(startingLocation)) {
      startMarkerRef.current?.remove();
      startMarkerRef.current = null;
      return;
    }

    if (!startMarkerRef.current) {
      const el = document.createElement("div");
      el.className =
        "flex h-7 items-center gap-1 rounded-full border-2 border-white bg-emerald-600 px-2 text-[11px] font-semibold text-white shadow-md";
      el.textContent = "Start";
      el.title = `Starting point: ${startingLocation.label}`;
      el.setAttribute(
        "aria-label",
        `Starting location: ${startingLocation.label}`
      );

      startMarkerRef.current = new Marker({ element: el, anchor: "center" })
        .setLngLat([startingLocation.longitude, startingLocation.latitude])
        .addTo(map);
    } else {
      startMarkerRef.current.setLngLat([
        startingLocation.longitude,
        startingLocation.latitude,
      ]);
      const el = startMarkerRef.current.getElement();
      el.title = `Starting point: ${startingLocation.label}`;
      el.setAttribute(
        "aria-label",
        `Starting location: ${startingLocation.label}`
      );
    }
  }, [isMapLoaded, startingLocation]);

  const selectedStyle = selectedPlace
    ? getCategoryMarkerStyle(selectedPlace.category)
    : null;
  const selectedDiscountBadge = selectedPlace
    ? getDiscountBadgeLabel(selectedPlace)
    : null;

  return (
    <div
      className={
        containerClassName ??
        "relative h-[68dvh] min-h-[460px] w-full overflow-hidden rounded-2xl border border-zinc-200 bg-zinc-100 shadow-xs sm:h-[70dvh] sm:min-h-[540px] dark:border-zinc-800 dark:bg-zinc-900"
      }
    >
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
            className="pointer-events-none absolute top-12 left-1/2 z-10 -translate-x-1/2 rounded-full border border-zinc-200 bg-white/95 px-3.5 py-1.5 text-xs font-medium text-zinc-700 shadow-sm backdrop-blur-xs sm:top-3 dark:border-zinc-800 dark:bg-zinc-950/95 dark:text-zinc-300"
          >
            Loading places…
          </div>
        )}

      {isMapLoaded && !mapError && effectivePlacesError && (
        <div
          role="alert"
          className="absolute top-12 left-1/2 z-10 flex max-w-[calc(100%-1.5rem)] -translate-x-1/2 items-center gap-2.5 rounded-xl border border-red-200 bg-white/95 px-3.5 py-2 text-xs text-red-700 shadow-sm backdrop-blur-xs sm:top-3 sm:max-w-[calc(100%-6rem)] dark:border-red-900/60 dark:bg-zinc-950/95 dark:text-red-300"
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
          <div className="absolute top-12 left-1/2 z-10 max-w-[calc(100%-1.5rem)] -translate-x-1/2 sm:top-3 sm:max-w-[calc(100%-6rem)]">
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
              actions={renderPlaceActions?.(placeDetails)}
              className="h-full max-h-full"
            />
          ) : (
            <div className="flex flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white p-4 shadow-lg dark:border-zinc-800 dark:bg-zinc-950">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {selectedStyle && (
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${selectedStyle.badgeClass}`}
                      >
                        {selectedStyle.label}
                      </span>
                    )}
                    {selectedDiscountBadge && (
                      <span className="inline-flex items-center rounded-full bg-emerald-600 px-2.5 py-0.5 text-xs font-semibold text-white">
                        {selectedDiscountBadge}
                      </span>
                    )}
                  </div>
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
