"use client";

import {
  BUDGET_OPTIONS,
  COMPANION_OPTIONS,
  DISTANCE_RANGE_OPTIONS,
  MOOD_OPTIONS,
} from "@/lib/planner/options";
import type { SavedHangoutPlan } from "@/types/planner";

interface SavedPlansPanelProps {
  plans: SavedHangoutPlan[];
  activePlanId: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  deletingPlanId: string | null;
  onRetry: () => void;
  onLoadPlan: (plan: SavedHangoutPlan) => void;
  onDeletePlan: (planId: string) => void;
}

function getLabel(
  options: readonly { value: string; label: string }[],
  value: string
): string {
  return options.find((item) => item.value === value)?.label ?? value;
}

function formatUpdatedAt(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

/**
 * Lists persisted hangout plans (temporary guest plans or authenticated user plans)
 * so visitors can reopen, edit, or delete them.
 */
export function SavedPlansPanel({
  plans,
  activePlanId,
  isAuthenticated,
  isLoading,
  error,
  deletingPlanId,
  onRetry,
  onLoadPlan,
  onDeletePlan,
}: SavedPlansPanelProps) {
  return (
    <section
      aria-label="Saved hangout plans"
      className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs sm:p-6 dark:border-zinc-800 dark:bg-zinc-900"
    >
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400">
              Saved Plans
            </span>
            <span className="rounded-full border border-zinc-200 bg-zinc-50 px-2.5 py-0.5 text-[11px] font-medium text-zinc-600 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-400">
              {isAuthenticated ? "Account plans" : "Temporary browser plans"}
            </span>
          </div>
          <h2 className="text-lg font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
            Your Saved Hangouts
          </h2>
          <p className="text-xs text-zinc-600 dark:text-zinc-400">
            {isAuthenticated
              ? "Plans saved to your account."
              : "Plans are saved temporarily for this browser so you can revisit, reorder, and update them."}
          </p>
        </div>

        {!isLoading && plans.length > 0 && (
          <span className="w-fit shrink-0 rounded-full bg-zinc-100 px-2.5 py-1 text-xs font-medium text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
            {plans.length} {plans.length === 1 ? "plan" : "plans"}
          </span>
        )}
      </div>

      {isLoading && (
        <div className="mt-4 space-y-2.5" aria-busy="true">
          <div className="h-16 animate-pulse rounded-xl border border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-950" />
        </div>
      )}

      {!isLoading && error && (
        <div
          role="alert"
          className="mt-4 flex flex-col gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800 sm:flex-row sm:items-center sm:justify-between dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={onRetry}
            className="w-fit shrink-0 rounded-lg border border-red-300 bg-white px-3 py-1 font-medium text-red-800 transition-colors hover:bg-red-100 dark:border-red-800 dark:bg-zinc-950 dark:text-red-200"
          >
            Retry
          </button>
        </div>
      )}

      {!isLoading && !error && plans.length === 0 && (
        <div className="mt-4 rounded-xl border border-dashed border-zinc-200 bg-zinc-50 px-4 py-5 text-center text-xs text-zinc-500 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-400">
          No saved plans yet. Generate a hangout plan below and click{" "}
          <strong className="font-semibold text-zinc-700 dark:text-zinc-200">
            Save Plan
          </strong>{" "}
          to store it.
        </div>
      )}

      {!isLoading && !error && plans.length > 0 && (
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">
          {plans.map((savedPlan) => {
            const isActive = savedPlan.id === activePlanId;
            const isDeleting = savedPlan.id === deletingPlanId;
            const moodLabel = getLabel(
              MOOD_OPTIONS,
              savedPlan.preferences.mood
            );
            const budgetLabel = getLabel(
              BUDGET_OPTIONS,
              savedPlan.preferences.budget
            );
            const companionLabel = getLabel(
              COMPANION_OPTIONS,
              savedPlan.preferences.companions
            );
            const distanceLabel =
              savedPlan.preferences.distanceRange !== "any"
                ? getLabel(
                    DISTANCE_RANGE_OPTIONS,
                    savedPlan.preferences.distanceRange
                  )
                : null;

            return (
              <li
                key={savedPlan.id}
                className={`flex flex-col justify-between gap-3 rounded-xl border p-4 transition-colors ${
                  isActive
                    ? "border-amber-400 bg-amber-50/40 ring-1 ring-amber-400 dark:border-amber-500/70 dark:bg-amber-950/20 dark:ring-amber-500/50"
                    : "border-zinc-200 bg-zinc-50/70 dark:border-zinc-800 dark:bg-zinc-950/70"
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-semibold text-zinc-900 dark:text-zinc-50">
                        {savedPlan.title}
                      </h3>
                      <p className="mt-0.5 text-[11px] text-zinc-500 dark:text-zinc-400">
                        {savedPlan.stops.length}{" "}
                        {savedPlan.stops.length === 1 ? "stop" : "stops"} ·
                        Updated {formatUpdatedAt(savedPlan.updatedAt)}
                      </p>
                    </div>

                    {isActive && (
                      <span className="shrink-0 rounded-full bg-amber-500 px-2 py-0.5 text-[11px] font-semibold text-zinc-950">
                        Active
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    <span className="rounded-full border border-zinc-200 bg-white px-2 py-0.5 text-[11px] font-medium text-zinc-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300">
                      {moodLabel}
                    </span>
                    <span className="rounded-full border border-zinc-200 bg-white px-2 py-0.5 text-[11px] font-medium text-zinc-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300">
                      {budgetLabel}
                    </span>
                    <span className="rounded-full border border-zinc-200 bg-white px-2 py-0.5 text-[11px] font-medium text-zinc-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300">
                      {companionLabel}
                    </span>
                    {distanceLabel && (
                      <span className="rounded-full border border-zinc-200 bg-white px-2 py-0.5 text-[11px] font-medium text-zinc-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300">
                        {distanceLabel}
                      </span>
                    )}
                  </div>

                  {savedPlan.stops.length > 0 && (
                    <p className="line-clamp-2 text-xs text-zinc-600 dark:text-zinc-400">
                      {savedPlan.stops
                        .map((stop, index) => `${index + 1}. ${stop.place.name}`)
                        .join(" · ")}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-end gap-2 border-t border-zinc-200/80 pt-2.5 dark:border-zinc-800/80">
                  <button
                    type="button"
                    onClick={() => onLoadPlan(savedPlan)}
                    disabled={isDeleting}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                      isActive
                        ? "border border-zinc-300 bg-white text-zinc-800 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
                        : "bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-zinc-200"
                    }`}
                  >
                    {isActive ? "Reload" : "Open & edit"}
                  </button>

                  <button
                    type="button"
                    onClick={() => onDeletePlan(savedPlan.id)}
                    disabled={isDeleting}
                    aria-label={`Delete ${savedPlan.title}`}
                    className="rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-600 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-700 disabled:opacity-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:border-red-900/60 dark:hover:bg-red-950/50 dark:hover:text-red-300"
                  >
                    {isDeleting ? "Deleting…" : "Delete"}
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
