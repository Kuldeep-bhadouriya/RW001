"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CityMap } from "@/components/map/CityMap";
import { HangoutPlanView } from "@/components/planner/HangoutPlanView";
import { PreferenceSelector } from "@/components/planner/PreferenceSelector";
import { SavedPlansPanel } from "@/components/planner/SavedPlansPanel";
import { StartingLocationSelector } from "@/components/planner/StartingLocationSelector";
import { fetchMapPlaces } from "@/lib/places/client";
import { getDiscountBadgeLabel } from "@/lib/places/discounts";
import {
  formatApproximateDistance,
  hasValidCoordinates,
} from "@/lib/places/distance";
import {
  createSavedHangoutPlan,
  deleteSavedHangoutPlan,
  fetchHangoutPlan,
  fetchSavedHangoutPlans,
  toSavePlanStops,
  updateSavedHangoutPlan,
} from "@/lib/planner/client";
import {
  BUDGET_OPTIONS,
  COMPANION_OPTIONS,
  DISTANCE_RANGE_OPTIONS,
  INITIAL_HANGOUT_PREFERENCES,
  MOOD_OPTIONS,
} from "@/lib/planner/options";
import type { MapPlace, PlaceDetails } from "@/types/place";
import type {
  CompleteHangoutPreferences,
  HangoutBudget,
  HangoutCompanions,
  HangoutDistanceRange,
  HangoutMood,
  HangoutPlanResult,
  HangoutPreferences,
  PreferenceOption,
  RecommendedStop,
  SavedHangoutPlan,
  StartingLocation,
} from "@/types/planner";

function getOptionLabel<T extends string>(
  options: readonly PreferenceOption<T>[],
  value: T | null
): string | null {
  if (value === null) return null;
  return options.find((option) => option.value === value)?.label ?? null;
}

function isCompletePreferences(
  preferences: HangoutPreferences
): preferences is CompleteHangoutPreferences {
  return (
    preferences.mood !== null &&
    preferences.budget !== null &&
    preferences.companions !== null
  );
}

function isSameStartingLocation(
  a: StartingLocation | null,
  b: StartingLocation | null
): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  return (
    a.label === b.label &&
    a.latitude === b.latitude &&
    a.longitude === b.longitude &&
    a.source === b.source
  );
}

function isSamePreferences(
  a: CompleteHangoutPreferences,
  b: CompleteHangoutPreferences
): boolean {
  return (
    a.mood === b.mood &&
    a.budget === b.budget &&
    a.companions === b.companions &&
    a.distanceRange === b.distanceRange &&
    isSameStartingLocation(a.startingLocation, b.startingLocation)
  );
}

function buildDefaultPlanTitle(mood: HangoutMood): string {
  const moodLabel =
    MOOD_OPTIONS.find((option) => option.value === mood)?.label ?? "Local";
  return `${moodLabel} Hangout in Gwalior`;
}

/**
 * Interactive Local Hangout Planner with preference selection, distance ranking,
 * map integration, and temporary/user-owned plan persistence.
 */
export function HangoutPlanner() {
  const [preferences, setPreferences] = useState<HangoutPreferences>(
    INITIAL_HANGOUT_PREFERENCES
  );
  const [plan, setPlan] = useState<HangoutPlanResult | null>(null);
  const [stops, setStops] = useState<RecommendedStop[]>([]);
  const [generatedFor, setGeneratedFor] =
    useState<CompleteHangoutPreferences | null>(null);
  const [variation, setVariation] = useState(0);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationError, setGenerationError] = useState<string | null>(null);

  const [savedPlans, setSavedPlans] = useState<SavedHangoutPlan[]>([]);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isSavedPlansLoading, setIsSavedPlansLoading] = useState(true);
  const [savedPlansError, setSavedPlansError] = useState<string | null>(null);
  const [activeSavedPlanId, setActiveSavedPlanId] = useState<string | null>(
    null
  );
  const [planTitle, setPlanTitle] = useState("");
  const [isSavingPlan, setIsSavingPlan] = useState(false);
  const [savePlanError, setSavePlanError] = useState<string | null>(null);
  const [savePlanMessage, setSavePlanMessage] = useState<string | null>(null);
  const [deletingPlanId, setDeletingPlanId] = useState<string | null>(null);

  const [cityPlaces, setCityPlaces] = useState<MapPlace[]>([]);
  const [selectedMapPlaceId, setSelectedMapPlaceId] = useState<string | null>(
    null
  );

  const abortRef = useRef<AbortController | null>(null);
  const planSectionRef = useRef<HTMLDivElement | null>(null);

  const loadSavedPlans = useCallback(async (signal?: AbortSignal) => {
    setIsSavedPlansLoading(true);
    setSavedPlansError(null);

    try {
      const result = await fetchSavedHangoutPlans(signal);
      if (!signal?.aborted) {
        setSavedPlans(result.plans);
        setIsAuthenticated(result.isAuthenticated);
      }
    } catch (err) {
      if (signal?.aborted) return;
      setSavedPlansError(
        err instanceof Error
          ? err.message
          : "Unable to load saved plans right now."
      );
    } finally {
      if (!signal?.aborted) {
        setIsSavedPlansLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    fetchMapPlaces("gwalior", controller.signal)
      .then((places) => {
        if (!controller.signal.aborted) {
          setCityPlaces(places);
        }
      })
      .catch(() => {
        // Map falls back to recommended stop places if the full city list fails.
      });

    queueMicrotask(() => {
      void loadSavedPlans(controller.signal);
    });

    return () => {
      controller.abort();
      abortRef.current?.abort();
    };
  }, [loadSavedPlans]);

  const handleMoodChange = useCallback((mood: HangoutMood | null) => {
    setPreferences((prev) => ({ ...prev, mood }));
    setSavePlanMessage(null);
  }, []);

  const handleBudgetChange = useCallback((budget: HangoutBudget | null) => {
    setPreferences((prev) => ({ ...prev, budget }));
    setSavePlanMessage(null);
  }, []);

  const handleCompanionsChange = useCallback(
    (companions: HangoutCompanions | null) => {
      setPreferences((prev) => ({ ...prev, companions }));
      setSavePlanMessage(null);
    },
    []
  );

  const handleStartingLocationChange = useCallback(
    (startingLocation: StartingLocation | null) => {
      setPreferences((prev) => ({ ...prev, startingLocation }));
      setSavePlanMessage(null);
    },
    []
  );

  const handleDistanceRangeChange = useCallback(
    (distanceRange: HangoutDistanceRange | null) => {
      setPreferences((prev) => ({
        ...prev,
        distanceRange: distanceRange ?? "any",
      }));
      setSavePlanMessage(null);
    },
    []
  );

  const handleReset = useCallback(() => {
    abortRef.current?.abort();
    setPreferences(INITIAL_HANGOUT_PREFERENCES);
    setPlan(null);
    setStops([]);
    setGeneratedFor(null);
    setVariation(0);
    setIsGenerating(false);
    setGenerationError(null);
    setActiveSavedPlanId(null);
    setPlanTitle("");
    setSavePlanError(null);
    setSavePlanMessage(null);
    setSelectedMapPlaceId(null);
  }, []);

  const selectedCoreCount = useMemo(() => {
    let count = 0;
    if (preferences.mood !== null) count += 1;
    if (preferences.budget !== null) count += 1;
    if (preferences.companions !== null) count += 1;
    return count;
  }, [preferences]);

  const hasAnySelection =
    selectedCoreCount > 0 ||
    preferences.startingLocation !== null ||
    preferences.distanceRange !== "any";

  const isComplete = isCompletePreferences(preferences);

  const hasStalePreferences = useMemo(() => {
    if (!generatedFor) return false;
    if (!isCompletePreferences(preferences)) return true;
    return !isSamePreferences(preferences, generatedFor);
  }, [generatedFor, preferences]);

  const activeSavedPlan = useMemo(
    () => savedPlans.find((item) => item.id === activeSavedPlanId) ?? null,
    [activeSavedPlanId, savedPlans]
  );

  const hasUnsavedChanges = useMemo(() => {
    if (!plan) return false;
    if (!activeSavedPlan) return true;

    const trimmedCurrentTitle = planTitle.trim();
    if (trimmedCurrentTitle !== activeSavedPlan.title) {
      return true;
    }

    if (
      isCompletePreferences(preferences) &&
      !isSamePreferences(preferences, activeSavedPlan.preferences)
    ) {
      return true;
    }

    if (stops.length !== activeSavedPlan.stops.length) {
      return true;
    }

    return stops.some(
      (stop, index) => stop.place.id !== activeSavedPlan.stops[index]?.place.id
    );
  }, [activeSavedPlan, plan, planTitle, preferences, stops]);

  const runPlanGeneration = useCallback(
    async (isRegeneration: boolean) => {
      if (!isCompletePreferences(preferences)) {
        return;
      }

      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      const nextVariation = isRegeneration ? variation + 1 : 0;
      const excludePlaceIds = isRegeneration
        ? stops.map((stop) => stop.place.id)
        : [];

      setIsGenerating(true);
      setGenerationError(null);
      setSavePlanError(null);
      setSavePlanMessage(null);

      try {
        const nextPlan = await fetchHangoutPlan({
          mood: preferences.mood,
          budget: preferences.budget,
          companions: preferences.companions,
          distanceRange: preferences.distanceRange,
          startingLocation: preferences.startingLocation,
          variation: nextVariation,
          excludePlaceIds,
          signal: controller.signal,
        });

        if (controller.signal.aborted) return;

        setPlan(nextPlan);
        setStops(nextPlan.stops);
        setSelectedMapPlaceId(nextPlan.stops[0]?.place.id ?? null);
        setGeneratedFor({
          mood: preferences.mood,
          budget: preferences.budget,
          companions: preferences.companions,
          distanceRange: preferences.distanceRange,
          startingLocation: preferences.startingLocation,
        });
        setVariation(nextVariation);

        if (!activeSavedPlanId) {
          setPlanTitle(buildDefaultPlanTitle(preferences.mood));
        }

        if (!isRegeneration) {
          requestAnimationFrame(() => {
            planSectionRef.current?.scrollIntoView({
              behavior: "smooth",
              block: "nearest",
            });
          });
        }
      } catch (err) {
        if (controller.signal.aborted) return;
        setGenerationError(
          err instanceof Error
            ? err.message
            : "Unable to generate hangout recommendations right now."
        );
      } finally {
        if (!controller.signal.aborted) {
          setIsGenerating(false);
        }
      }
    },
    [activeSavedPlanId, preferences, stops, variation]
  );

  const persistPlan = useCallback(
    async (mode: "save" | "save-as-new") => {
      const targetPrefs = isCompletePreferences(preferences)
        ? preferences
        : generatedFor;

      if (!targetPrefs) {
        setSavePlanError("Select mood, budget, and companions before saving.");
        return;
      }

      setIsSavingPlan(true);
      setSavePlanError(null);
      setSavePlanMessage(null);

      const payload = {
        title: planTitle.trim() || buildDefaultPlanTitle(targetPrefs.mood),
        citySlug: "gwalior",
        preferences: targetPrefs,
        stops: toSavePlanStops(stops),
      };

      try {
        const saved =
          mode === "save" && activeSavedPlanId
            ? await updateSavedHangoutPlan(activeSavedPlanId, payload)
            : await createSavedHangoutPlan(payload);

        setSavedPlans((prev) => [
          saved,
          ...prev.filter((item) => item.id !== saved.id),
        ]);
        setActiveSavedPlanId(saved.id);
        setPlanTitle(saved.title);
        setGeneratedFor(saved.preferences);
        setSavePlanMessage(
          mode === "save" && activeSavedPlanId
            ? "Plan changes saved."
            : saved.isTemporary
              ? "Temporary plan saved for this browser."
              : "Plan saved to your account."
        );
      } catch (err) {
        setSavePlanError(
          err instanceof Error
            ? err.message
            : "Unable to save your hangout plan right now."
        );
      } finally {
        setIsSavingPlan(false);
      }
    },
    [activeSavedPlanId, generatedFor, planTitle, preferences, stops]
  );

  const handleLoadSavedPlan = useCallback((saved: SavedHangoutPlan) => {
    abortRef.current?.abort();
    setPreferences(saved.preferences);
    setGeneratedFor(saved.preferences);
    setStops(saved.stops);
    setActiveSavedPlanId(saved.id);
    setPlanTitle(saved.title);
    setVariation(0);
    setGenerationError(null);
    setSavePlanError(null);
    setSavePlanMessage(null);
    setSelectedMapPlaceId(saved.stops[0]?.place.id ?? null);

    setPlan({
      citySlug: saved.citySlug,
      stops: saved.stops,
      status:
        saved.stops.length >= 4
          ? "complete"
          : saved.stops.length > 0
            ? "partial"
            : "insufficient",
      requestedCount: Math.max(saved.stops.length, 4),
      totalCandidatesEvaluated: saved.stops.length,
      suitableCount: saved.stops.length,
      startingLocation: saved.preferences.startingLocation,
      distanceRange: saved.preferences.distanceRange,
      notice: null,
      generatedAt: saved.updatedAt,
    });

    requestAnimationFrame(() => {
      planSectionRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "nearest",
      });
    });
  }, []);

  const handleDeleteSavedPlan = useCallback(
    async (planId: string) => {
      setDeletingPlanId(planId);
      setSavePlanError(null);

      try {
        await deleteSavedHangoutPlan(planId);
        setSavedPlans((prev) => prev.filter((item) => item.id !== planId));
        if (activeSavedPlanId === planId) {
          setActiveSavedPlanId(null);
          setSavePlanMessage(
            "Deleted saved plan. Current stops remain on screen if you want to save again."
          );
        }
      } catch (err) {
        setSavedPlansError(
          err instanceof Error
            ? err.message
            : "Unable to delete this hangout plan right now."
        );
      } finally {
        setDeletingPlanId(null);
      }
    },
    [activeSavedPlanId]
  );

  const handleRemoveStop = useCallback((placeId: string) => {
    setStops((prev) => prev.filter((stop) => stop.place.id !== placeId));
    setSavePlanMessage(null);
  }, []);

  const handleMoveStop = useCallback(
    (index: number, direction: "up" | "down") => {
      setStops((prev) => {
        const targetIndex = direction === "up" ? index - 1 : index + 1;
        if (
          index < 0 ||
          index >= prev.length ||
          targetIndex < 0 ||
          targetIndex >= prev.length
        ) {
          return prev;
        }

        const next = [...prev];
        const [moved] = next.splice(index, 1);
        next.splice(targetIndex, 0, moved);
        return next;
      });
      setSavePlanMessage(null);
    },
    []
  );

  const mapPlaces = useMemo(() => {
    const byId = new Map<string, MapPlace>();
    for (const place of cityPlaces) {
      byId.set(place.id, place);
    }
    for (const stop of stops) {
      if (!byId.has(stop.place.id)) {
        byId.set(stop.place.id, stop.place);
      }
    }
    return Array.from(byId.values());
  }, [cityPlaces, stops]);

  const plannedPlaceOrder = useMemo(() => {
    const order: Record<string, number> = {};
    stops.forEach((stop, index) => {
      order[stop.place.id] = index + 1;
    });
    return order;
  }, [stops]);

  const knownPlaceDetails = useMemo(() => {
    const details: Record<string, PlaceDetails> = {};
    for (const stop of stops) {
      details[stop.place.id] = stop.place;
    }
    return details;
  }, [stops]);

  const renderPlaceActions = useCallback(
    (place: PlaceDetails) => {
      const stopIndex = stops.findIndex((stop) => stop.place.id === place.id);
      if (stopIndex === -1) return null;

      const stop = stops[stopIndex];
      const distanceLabel = formatApproximateDistance(stop.distanceKm);

      return (
        <span className="inline-flex items-center rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-medium text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/50 dark:text-amber-300">
          Stop #{stopIndex + 1} of {stops.length} · {stop.suggestedRole}
          {distanceLabel ? ` · ${distanceLabel}` : ""}
        </span>
      );
    },
    [stops]
  );

  const summaryRows = [
    {
      key: "mood",
      label: "Mood",
      value: getOptionLabel(MOOD_OPTIONS, preferences.mood),
      onClear: () => handleMoodChange(null),
    },
    {
      key: "budget",
      label: "Budget",
      value: getOptionLabel(BUDGET_OPTIONS, preferences.budget),
      onClear: () => handleBudgetChange(null),
    },
    {
      key: "companions",
      label: "Companions",
      value: getOptionLabel(COMPANION_OPTIONS, preferences.companions),
      onClear: () => handleCompanionsChange(null),
    },
    {
      key: "startingLocation",
      label: "Starting Point",
      value: preferences.startingLocation?.label ?? null,
      onClear: () => handleStartingLocationChange(null),
    },
    {
      key: "distanceRange",
      label: "Distance Range",
      value: getOptionLabel(DISTANCE_RANGE_OPTIONS, preferences.distanceRange),
      onClear:
        preferences.distanceRange !== "any"
          ? () => handleDistanceRangeChange("any")
          : null,
    },
  ] as const;

  const activeStartLocation = plan
    ? plan.startingLocation
    : preferences.startingLocation;
  const hasStartCoords = hasValidCoordinates(activeStartLocation);
  const showPlanWorkspace = Boolean(plan || isGenerating || generationError);

  return (
    <div className="space-y-8">
      <SavedPlansPanel
        plans={savedPlans}
        activePlanId={activeSavedPlanId}
        isAuthenticated={isAuthenticated}
        isLoading={isSavedPlansLoading}
        error={savedPlansError}
        deletingPlanId={deletingPlanId}
        onRetry={() => void loadSavedPlans()}
        onLoadPlan={handleLoadSavedPlan}
        onDeletePlan={(planId) => void handleDeleteSavedPlan(planId)}
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
        <div className="space-y-5">
          <PreferenceSelector
            kicker="01 / Mood"
            title="What kind of vibe are you looking for?"
            description="Pick the overall mood for your Gwalior outing."
            options={MOOD_OPTIONS}
            value={preferences.mood}
            onChange={handleMoodChange}
          />

          <PreferenceSelector
            kicker="02 / Budget"
            title="How much would you like to spend?"
            description="Choose a comfortable spend level for the hangout."
            options={BUDGET_OPTIONS}
            value={preferences.budget}
            onChange={handleBudgetChange}
          />

          <PreferenceSelector
            kicker="03 / Companions"
            title="Who is joining you?"
            description="Tailor the outing to your group size and company."
            options={COMPANION_OPTIONS}
            value={preferences.companions}
            onChange={handleCompanionsChange}
            columnsClassName="grid-cols-1 sm:grid-cols-2"
          />

          <StartingLocationSelector
            kicker="04 / Starting Point"
            cityPlaces={cityPlaces}
            value={preferences.startingLocation}
            onChange={handleStartingLocationChange}
          />

          <PreferenceSelector
            kicker="05 / Distance"
            title="How far are you willing to travel?"
            description="Optionally limit recommendations by approximate distance from your starting point."
            options={DISTANCE_RANGE_OPTIONS}
            value={preferences.distanceRange}
            onChange={handleDistanceRangeChange}
            columnsClassName="grid-cols-1 sm:grid-cols-2"
          />
        </div>

        <aside
          aria-label="Selected hangout preferences"
          className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs sm:p-6 lg:sticky lg:top-24 dark:border-zinc-800 dark:bg-zinc-900"
        >
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400">
              Hangout Brief
            </span>
            <span
              aria-live="polite"
              className="rounded-full bg-zinc-100 px-2.5 py-0.5 text-xs font-medium text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
            >
              {selectedCoreCount} of 3 required
            </span>
          </div>

          <h2 className="mt-2 text-lg font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
            Your Preferences
          </h2>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
            Pick mood, budget, and companions, plus an optional starting point
            to rank by distance.
          </p>

          <dl className="mt-5 space-y-2.5 border-t border-zinc-200/80 pt-4 dark:border-zinc-800/80">
            {summaryRows.map((row) => (
              <div
                key={row.key}
                className="flex items-center justify-between gap-3 rounded-xl border border-zinc-200/80 bg-zinc-50 px-3.5 py-2.5 dark:border-zinc-800/80 dark:bg-zinc-950"
              >
                <div className="min-w-0">
                  <dt className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                    {row.label}
                  </dt>
                  <dd
                    className={`mt-0.5 truncate text-sm font-semibold ${
                      row.value
                        ? "text-zinc-900 dark:text-zinc-50"
                        : "font-normal text-zinc-400 dark:text-zinc-500"
                    }`}
                  >
                    {row.value ?? "Not selected"}
                  </dd>
                </div>

                {row.value && row.onClear && (
                  <button
                    type="button"
                    onClick={row.onClear}
                    aria-label={`Clear ${row.label} selection`}
                    className="shrink-0 rounded-md px-2 py-1 text-xs font-medium text-zinc-500 transition-colors hover:bg-zinc-200/70 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
                  >
                    Clear
                  </button>
                )}
              </div>
            ))}
          </dl>

          {preferences.distanceRange !== "any" &&
            !hasValidCoordinates(preferences.startingLocation) && (
              <p className="mt-3 rounded-xl border border-dashed border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-600 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-400">
                Choose a starting point in step 04 to apply your distance range.
              </p>
            )}

          <div className="mt-5 space-y-2.5 border-t border-zinc-200/80 pt-4 dark:border-zinc-800/80">
            <button
              type="button"
              onClick={() =>
                void runPlanGeneration(Boolean(plan && !hasStalePreferences))
              }
              disabled={!isComplete || isGenerating}
              className="w-full rounded-xl bg-zinc-900 px-4 py-3 text-sm font-medium text-white transition-colors hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-zinc-200"
            >
              {isGenerating
                ? "Generating plan…"
                : plan && !hasStalePreferences
                  ? "Regenerate Hangout Plan"
                  : "Generate Hangout Plan"}
            </button>

            <button
              type="button"
              onClick={handleReset}
              disabled={!hasAnySelection && !plan}
              className="w-full rounded-xl border border-zinc-200 bg-white px-4 py-2.5 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-200 dark:hover:bg-zinc-800"
            >
              Reset preferences
            </button>
          </div>
        </aside>
      </div>

      {showPlanWorkspace && (
        <div
          ref={planSectionRef}
          className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] xl:items-start"
        >
          <HangoutPlanView
            plan={plan}
            stops={stops}
            selectedPlaceId={selectedMapPlaceId}
            isGenerating={isGenerating}
            error={generationError}
            hasStalePreferences={hasStalePreferences}
            activeSavedPlanId={activeSavedPlanId}
            planTitle={planTitle}
            onPlanTitleChange={(nextTitle) => {
              setPlanTitle(nextTitle);
              setSavePlanMessage(null);
            }}
            hasUnsavedChanges={hasUnsavedChanges}
            isSaving={isSavingPlan}
            saveError={savePlanError}
            saveMessage={savePlanMessage}
            onSavePlan={() => void persistPlan("save")}
            onSaveAsNewPlan={() => void persistPlan("save-as-new")}
            onSelectStop={setSelectedMapPlaceId}
            onRegenerate={() => {
              if (isComplete) {
                void runPlanGeneration(!hasStalePreferences);
              }
            }}
            onRemoveStop={handleRemoveStop}
            onMoveStop={handleMoveStop}
          />

          <section
            aria-label="Hangout plan map"
            className="space-y-3 rounded-2xl border border-zinc-200 bg-white p-4 shadow-xs sm:p-5 xl:sticky xl:top-24 dark:border-zinc-800 dark:bg-zinc-900"
          >
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <span className="text-xs font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                  City Map View
                </span>
                <h2 className="text-lg font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
                  Planned Stops on the Map
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-3 text-xs text-zinc-600 dark:text-zinc-400">
                {hasStartCoords && (
                  <span className="inline-flex items-center gap-1.5">
                    <span className="inline-flex h-4 items-center rounded-full bg-emerald-600 px-1.5 text-[10px] font-semibold text-white">
                      Start
                    </span>
                    Starting point
                  </span>
                )}
                <span className="inline-flex items-center gap-1.5">
                  <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-zinc-900 text-[10px] font-bold text-white ring-2 ring-amber-400 dark:bg-zinc-100 dark:text-zinc-950">
                    1
                  </span>
                  In your plan
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="inline-block h-3 w-3 rounded-full bg-emerald-600 ring-2 ring-emerald-400" />
                  Discount available
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="inline-block h-3 w-3 rounded-full bg-zinc-400 opacity-50" />
                  Other places
                </span>
              </div>
            </div>

            {stops.length > 0 && (
              <div
                aria-label="Planned stop order"
                className="flex flex-wrap items-center gap-1.5"
              >
                {stops.map((stop, index) => {
                  const isSelected = selectedMapPlaceId === stop.place.id;
                  const discountBadge = getDiscountBadgeLabel(stop.place);
                  return (
                    <button
                      key={stop.place.id}
                      type="button"
                      onClick={() =>
                        setSelectedMapPlaceId(isSelected ? null : stop.place.id)
                      }
                      aria-pressed={isSelected}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors ${
                        isSelected
                          ? "border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950"
                          : "border-zinc-200 bg-zinc-50 text-zinc-700 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300 dark:hover:bg-zinc-800"
                      }`}
                    >
                      <span
                        className={`inline-flex h-4 w-4 items-center justify-center rounded-full text-[10px] font-bold ${
                          isSelected
                            ? "bg-amber-400 text-zinc-950"
                            : "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950"
                        }`}
                      >
                        {index + 1}
                      </span>
                      <span className="max-w-[140px] truncate">
                        {stop.place.name}
                      </span>
                      {discountBadge && (
                        <span className="rounded-full bg-emerald-600 px-1.5 py-0.5 text-[10px] font-bold leading-none text-white">
                          {discountBadge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}

            <CityMap
              places={mapPlaces}
              isLoading={isGenerating && mapPlaces.length === 0}
              selectedPlaceId={selectedMapPlaceId}
              onSelectedPlaceIdChange={setSelectedMapPlaceId}
              plannedPlaceOrder={plannedPlaceOrder}
              startingLocation={activeStartLocation}
              knownPlaceDetails={knownPlaceDetails}
              renderPlaceActions={renderPlaceActions}
              containerClassName="relative h-[460px] w-full overflow-hidden rounded-xl border border-zinc-200 bg-zinc-100 sm:h-[520px] dark:border-zinc-800 dark:bg-zinc-900"
            />
          </section>
        </div>
      )}
    </div>
  );
}
