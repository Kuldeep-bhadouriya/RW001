"use client";

import { useId } from "react";
import type { PreferenceOption } from "@/types/planner";

interface PreferenceSelectorProps<T extends string> {
  /** Short uppercase step or category label shown above the heading. */
  kicker?: string;
  /** Section heading displayed to the user. */
  title: string;
  /** Supporting helper copy explaining what this preference controls. */
  description: string;
  /** Selectable options rendered inside the group. */
  options: readonly PreferenceOption<T>[];
  /** Currently selected option value, or null when unset. */
  value: T | null;
  /** Invoked with the new value, or null when the active option is deselected. */
  onChange: (nextValue: T | null) => void;
  /** Responsive grid classes controlling option layout across breakpoints. */
  columnsClassName?: string;
}

/**
 * Reusable accessible card group for single-select planner preferences.
 */
export function PreferenceSelector<T extends string>({
  kicker,
  title,
  description,
  options,
  value,
  onChange,
  columnsClassName = "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3",
}: PreferenceSelectorProps<T>) {
  const headingId = useId();
  const selectedOption = options.find((option) => option.value === value);

  return (
    <section
      aria-labelledby={headingId}
      className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs sm:p-6 dark:border-zinc-800 dark:bg-zinc-900"
    >
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          {kicker && (
            <p className="text-xs font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400">
              {kicker}
            </p>
          )}
          <h2
            id={headingId}
            className="text-lg font-semibold tracking-tight text-zinc-900 dark:text-zinc-50"
          >
            {title}
          </h2>
          <p className="text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
            {description}
          </p>
        </div>

        <span
          className={`inline-flex w-fit shrink-0 items-center rounded-full px-2.5 py-1 text-xs font-medium ${
            selectedOption
              ? "border border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/50 dark:text-amber-300"
              : "border border-zinc-200 bg-zinc-50 text-zinc-500 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-400"
          }`}
        >
          {selectedOption ? selectedOption.label : "Not selected"}
        </span>
      </div>

      <div
        role="group"
        aria-labelledby={headingId}
        className={`mt-4 grid gap-2.5 ${columnsClassName}`}
      >
        {options.map((option) => {
          const isSelected = option.value === value;

          return (
            <button
              key={option.value}
              type="button"
              aria-pressed={isSelected}
              onClick={() => onChange(isSelected ? null : option.value)}
              className={`group flex flex-col items-start rounded-xl border p-3.5 text-left transition-colors focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:outline-none ${
                isSelected
                  ? "border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950"
                  : "border-zinc-200 bg-zinc-50 text-zinc-900 hover:border-zinc-300 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100 dark:hover:border-zinc-700 dark:hover:bg-zinc-800/80"
              }`}
            >
              <div className="flex w-full items-center justify-between gap-2">
                <span className="text-sm font-semibold">{option.label}</span>
                <span
                  aria-hidden="true"
                  className={`inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full border transition-colors ${
                    isSelected
                      ? "border-amber-400 bg-amber-500 text-white dark:border-amber-600 dark:bg-amber-500 dark:text-zinc-950"
                      : "border-zinc-300 bg-white group-hover:border-zinc-400 dark:border-zinc-700 dark:bg-zinc-900 dark:group-hover:border-zinc-600"
                  }`}
                >
                  {isSelected && (
                    <span className="h-1.5 w-1.5 rounded-full bg-current" />
                  )}
                </span>
              </div>
              <span
                className={`mt-1 text-xs leading-relaxed ${
                  isSelected
                    ? "text-zinc-300 dark:text-zinc-600"
                    : "text-zinc-500 dark:text-zinc-400"
                }`}
              >
                {option.description}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
