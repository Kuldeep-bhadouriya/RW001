"use client";

import { getCategoryMarkerStyle } from "@/lib/map/marker-styles";
import {
  formatDiscountValidUntil,
  getDiscountBadgeLabel,
} from "@/lib/places/discounts";
import {
  formatApproximateDistance,
  hasValidCoordinates,
} from "@/lib/places/distance";
import { formatPriceRange } from "@/lib/places/formatters";
import type { HangoutPlanResult, RecommendedStop } from "@/types/planner";

interface HangoutPlanViewProps {
  plan: HangoutPlanResult | null;
  stops: RecommendedStop[];
  selectedPlaceId: string | null;
  isGenerating: boolean;
  error: string | null;
  hasStalePreferences: boolean;
  activeSavedPlanId: string | null;
  planTitle: string;
  onPlanTitleChange: (title: string) => void;
  hasUnsavedChanges: boolean;
  isSaving: boolean;
  saveError: string | null;
  saveMessage: string | null;
  onSavePlan: () => void;
  onSaveAsNewPlan: () => void;
  onSelectStop: (placeId: string | null) => void;
  onRegenerate: () => void;
  onRemoveStop: (placeId: string) => void;
  onMoveStop: (index: number, direction: "up" | "down") => void;
}

/**
 * Displays generated or saved hangout stops in sequence with persistence,
 * map selection, reorder, remove, and regenerate controls.
 */
export function HangoutPlanView({
  plan,
  stops,
  selectedPlaceId,
  isGenerating,
  error,
  hasStalePreferences,
  activeSavedPlanId,
  planTitle,
  onPlanTitleChange,
  hasUnsavedChanges,
  isSaving,
  saveError,
  saveMessage,
  onSavePlan,
  onSaveAsNewPlan,
  onSelectStop,
  onRegenerate,
  onRemoveStop,
  onMoveStop,
}: HangoutPlanViewProps) {
  if (!plan && !isGenerating && !error) {
    return null;
  }

  return (
    <section
      aria-label="Generated hangout plan"
      className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs sm:p-6 dark:border-zinc-800 dark:bg-zinc-900"
    >
      <div className="flex flex-col gap-3 border-b border-zinc-200/80 pb-4 sm:flex-row sm:items-center sm:justify-between dark:border-zinc-800/80">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400">
              Suggested Itinerary
            </span>
            {plan && !isGenerating && (
              <span className="rounded-full bg-zinc-100 px-2.5 py-0.5 text-xs font-medium text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                {stops.length} {stops.length === 1 ? "stop" : "stops"}
              </span>
            )}
          </div>
          <h2 className="text-xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
            Your Gwalior Hangout Plan
          </h2>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Ordered for a natural flow. Adjust the sequence or remove stops as
            needed.
          </p>
        </div>

        <button
          type="button"
          onClick={onRegenerate}
          disabled={isGenerating}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-zinc-200 bg-zinc-50 px-4 py-2.5 text-sm font-medium text-zinc-800 transition-colors hover:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:hover:bg-zinc-800"
        >
          <svg
            className={`h-4 w-4 ${isGenerating ? "animate-spin" : ""}`}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
            <path d="M3 3v5h5" />
            <path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16" />
            <path d="M16 16h5v5" />
          </svg>
          <span>{isGenerating ? "Generating…" : "Regenerate"}</span>
        </button>
      </div>

      {plan && !isGenerating && (
        <div className="mt-4 space-y-2.5 rounded-xl border border-zinc-200/80 bg-zinc-50/90 p-3.5 dark:border-zinc-800/80 dark:bg-zinc-950/70">
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex-1 space-y-1">
              <label
                htmlFor="hangout-plan-title"
                className="flex items-center gap-2 text-xs font-medium text-zinc-600 dark:text-zinc-400"
              >
                <span>Plan title</span>
                {activeSavedPlanId ? (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                      hasUnsavedChanges
                        ? "bg-amber-100 text-amber-900 dark:bg-amber-950/70 dark:text-amber-300"
                        : "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                    }`}
                  >
                    {hasUnsavedChanges ? "Unsaved changes" : "Saved"}
                  </span>
                ) : (
                  <span className="rounded-full bg-zinc-200/80 px-2 py-0.5 text-[11px] font-medium text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                    Not saved yet
                  </span>
                )}
              </label>
              <input
                id="hangout-plan-title"
                type="text"
                value={planTitle}
                maxLength={120}
                onChange={(event) => onPlanTitleChange(event.target.value)}
                placeholder="Name your hangout plan..."
                className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-amber-500 focus:outline-none dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-amber-400"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onSavePlan}
                disabled={
                  isSaving ||
                  stops.length === 0 ||
                  (Boolean(activeSavedPlanId) && !hasUnsavedChanges)
                }
                className="rounded-xl bg-zinc-900 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-zinc-200"
              >
                {isSaving
                  ? "Saving…"
                  : activeSavedPlanId
                    ? "Save Changes"
                    : "Save Plan"}
              </button>

              {activeSavedPlanId && (
                <button
                  type="button"
                  onClick={onSaveAsNewPlan}
                  disabled={isSaving || stops.length === 0}
                  className="rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
                >
                  Save as New
                </button>
              )}
            </div>
          </div>

          {stops.length === 0 && (
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              At least 1 stop is needed to save a plan.
            </p>
          )}

          {saveError && (
            <p
              role="alert"
              className="text-xs text-red-600 dark:text-red-400"
            >
              {saveError}
            </p>
          )}
          {saveMessage && !saveError && (
            <p
              role="status"
              className="text-xs text-emerald-700 dark:text-emerald-300"
            >
              {saveMessage}
            </p>
          )}
        </div>
      )}

      {hasStalePreferences && !isGenerating && (
        <div
          role="status"
          className="mt-4 flex flex-col gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900 sm:flex-row sm:items-center sm:justify-between dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200"
        >
          <span>
            Your preferences changed since this plan was generated.
          </span>
          <button
            type="button"
            onClick={onRegenerate}
            className="w-fit shrink-0 rounded-lg bg-zinc-900 px-3 py-1.5 font-medium text-white transition-colors hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-zinc-200"
          >
            Refresh plan
          </button>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="mt-4 flex flex-col gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 sm:flex-row sm:items-center sm:justify-between dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={onRegenerate}
            className="w-fit shrink-0 rounded-lg border border-red-300 bg-white px-3 py-1.5 text-xs font-medium text-red-800 transition-colors hover:bg-red-100 dark:border-red-800 dark:bg-zinc-950 dark:text-red-200 dark:hover:bg-red-950"
          >
            Try again
          </button>
        </div>
      )}

      {isGenerating && (
        <div className="mt-5 space-y-3" aria-busy="true" aria-live="polite">
          {[1, 2, 3].map((item) => (
            <div
              key={item}
              className="animate-pulse rounded-2xl border border-zinc-200 bg-zinc-50 p-4 dark:border-zinc-800 dark:bg-zinc-950"
            >
              <div className="flex items-center gap-3">
                <div className="h-7 w-7 rounded-full bg-zinc-200 dark:bg-zinc-800" />
                <div className="h-4 w-48 rounded bg-zinc-200 dark:bg-zinc-800" />
              </div>
              <div className="mt-3 h-3 w-full max-w-md rounded bg-zinc-200 dark:bg-zinc-800" />
            </div>
          ))}
        </div>
      )}

      {!isGenerating && plan && (
        <>
          {plan.notice && (
            <div
              role="status"
              className={`mt-4 rounded-xl border px-4 py-3 text-xs leading-relaxed ${
                plan.status === "complete"
                  ? "border-zinc-200 bg-zinc-50 text-zinc-600 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-400"
                  : "border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200"
              }`}
            >
              {plan.notice}
            </div>
          )}

          {stops.length === 0 ? (
            <div className="mt-5 rounded-2xl border border-dashed border-zinc-300 bg-zinc-50 p-8 text-center dark:border-zinc-800 dark:bg-zinc-950/60">
              <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                {plan.status === "insufficient"
                  ? "Too few suitable places matched these preferences"
                  : "No stops remaining in your plan"}
              </p>
              <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
                {plan.status === "insufficient"
                  ? "Try selecting another mood or companion option above, then generate a fresh plan."
                  : "You removed all suggested stops. Regenerate recommendations or adjust your preferences above."}
              </p>
              <button
                type="button"
                onClick={onRegenerate}
                className="mt-4 inline-flex items-center justify-center rounded-xl bg-zinc-900 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-zinc-200"
              >
                Regenerate recommendations
              </button>
            </div>
          ) : (
            <ol className="mt-5 space-y-3.5">
              {stops.map((stop, index) => {
                const categoryStyle = getCategoryMarkerStyle(
                  stop.place.category
                );
                const priceLabel = formatPriceRange(
                  stop.place.estimatedPriceRange
                );
                const displayTags = stop.place.tags
                  .filter((tag) => tag !== "sample-dataset")
                  .slice(0, 3);
                const isFirst = index === 0;
                const isLast = index === stops.length - 1;
                const isSelected = selectedPlaceId === stop.place.id;
                const distanceLabel = formatApproximateDistance(stop.distanceKm);
                const discountBadge = getDiscountBadgeLabel(stop.place);
                const discountValidUntil = formatDiscountValidUntil(
                  stop.place.discountValidUntil
                );
                const hasPlanStartCoords = hasValidCoordinates(
                  plan.startingLocation
                );

                return (
                  <li
                    key={stop.place.id}
                    className={`rounded-2xl border p-4 transition-colors sm:p-5 ${
                      isSelected
                        ? "border-amber-400 bg-amber-50/40 ring-1 ring-amber-400 dark:border-amber-500/70 dark:bg-amber-950/20 dark:ring-amber-500/50"
                        : "border-zinc-200 bg-zinc-50/70 dark:border-zinc-800 dark:bg-zinc-950/80"
                    }`}
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div className="flex min-w-0 items-start gap-3.5">
                        <span
                          aria-hidden="true"
                          className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                            isSelected
                              ? "bg-amber-500 text-zinc-950"
                              : "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950"
                          }`}
                        >
                          {index + 1}
                        </span>

                        <div className="min-w-0 space-y-1.5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="rounded-full border border-zinc-200 bg-white px-2.5 py-0.5 text-[11px] font-medium text-zinc-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300">
                              {stop.suggestedRole}
                            </span>
                            <span
                              className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-medium ${categoryStyle.badgeClass}`}
                            >
                              {categoryStyle.label}
                            </span>
                            {discountBadge && (
                              <span className="inline-flex items-center rounded-full bg-emerald-600 px-2.5 py-0.5 text-[11px] font-semibold text-white">
                                {discountBadge}
                              </span>
                            )}
                            {priceLabel && (
                              <span className="rounded-full border border-zinc-200 bg-white px-2.5 py-0.5 text-[11px] font-medium text-zinc-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300">
                                {priceLabel}
                              </span>
                            )}
                            {distanceLabel ? (
                              <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-300">
                                {distanceLabel} away
                              </span>
                            ) : (
                              hasPlanStartCoords && (
                                <span className="rounded-full border border-zinc-200 bg-white px-2.5 py-0.5 text-[11px] font-medium text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
                                  Distance unavailable
                                </span>
                              )
                            )}
                          </div>

                          <h3 className="text-base font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
                            <button
                              type="button"
                              onClick={() =>
                                onSelectStop(isSelected ? null : stop.place.id)
                              }
                              aria-pressed={isSelected}
                              className="text-left transition-colors hover:text-amber-700 focus:outline-none focus-visible:underline dark:hover:text-amber-300"
                            >
                              {stop.place.name}
                            </button>
                          </h3>

                          <p className="text-xs text-zinc-500 dark:text-zinc-400">
                            {stop.place.address}
                          </p>
                        </div>
                      </div>

                      <div className="flex shrink-0 flex-wrap items-center gap-1.5 self-end sm:self-start">
                        <button
                          type="button"
                          onClick={() =>
                            onSelectStop(isSelected ? null : stop.place.id)
                          }
                          aria-pressed={isSelected}
                          className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                            isSelected
                              ? "border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950"
                              : "border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
                          }`}
                        >
                          {isSelected ? "Showing details" : "View on map"}
                        </button>

                        <button
                          type="button"
                          onClick={() => onMoveStop(index, "up")}
                          disabled={isFirst}
                          aria-label={`Move ${stop.place.name} earlier in the plan`}
                          title="Move up"
                          className="inline-flex items-center justify-center rounded-lg border border-zinc-200 bg-white p-1.5 text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-900 disabled:cursor-not-allowed disabled:opacity-40 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-zinc-50"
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
                            <path d="m18 15-6-6-6 6" />
                          </svg>
                        </button>

                        <button
                          type="button"
                          onClick={() => onMoveStop(index, "down")}
                          disabled={isLast}
                          aria-label={`Move ${stop.place.name} later in the plan`}
                          title="Move down"
                          className="inline-flex items-center justify-center rounded-lg border border-zinc-200 bg-white p-1.5 text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-900 disabled:cursor-not-allowed disabled:opacity-40 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-zinc-50"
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
                            <path d="m6 9 6 6 6-6" />
                          </svg>
                        </button>

                        <button
                          type="button"
                          onClick={() => onRemoveStop(stop.place.id)}
                          aria-label={`Remove ${stop.place.name} from plan`}
                          className="rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-600 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:border-red-900/60 dark:hover:bg-red-950/50 dark:hover:text-red-300"
                        >
                          Remove
                        </button>
                      </div>
                    </div>

                    {stop.place.description && (
                      <p className="mt-3 text-sm leading-relaxed text-zinc-600 sm:pl-11 dark:text-zinc-400">
                        {stop.place.description}
                      </p>
                    )}

                    <div className="mt-3 space-y-2 sm:pl-11">
                      <div className="rounded-xl border border-amber-200/80 bg-amber-50/70 px-3.5 py-2.5 text-xs leading-relaxed text-amber-950 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
                        <span className="font-semibold">Why recommended: </span>
                        <span>{stop.reason}</span>
                      </div>
                      {discountBadge && (
                        <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/80 px-3.5 py-2.5 text-xs leading-relaxed text-emerald-950 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-200">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-semibold">
                              Discount ({discountBadge})
                            </span>
                            {discountValidUntil && (
                              <span className="text-[11px] text-emerald-700 dark:text-emerald-300">
                                Valid until {discountValidUntil}
                              </span>
                            )}
                          </div>
                          {stop.place.discountDetails && (
                            <p className="mt-1">
                              {stop.place.discountDetails}
                            </p>
                          )}
                        </div>
                      )}
                    </div>

                    {displayTags.length > 0 && (
                      <div className="mt-2.5 flex flex-wrap gap-1.5 sm:pl-11">
                        {displayTags.map((tag) => (
                          <span
                            key={tag}
                            className="rounded-md bg-zinc-200/70 px-2 py-0.5 text-[11px] text-zinc-700 dark:bg-zinc-900 dark:text-zinc-300"
                          >
                            #{tag}
                          </span>
                        ))}
                      </div>
                    )}
                  </li>
                );
              })}
            </ol>
          )}
        </>
      )}
    </section>
  );
}
