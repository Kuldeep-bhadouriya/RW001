import type { ReactNode } from "react";
import { getCategoryMarkerStyle } from "@/lib/map/marker-styles";
import {
  formatDiscountValidUntil,
  getDiscountBadgeLabel,
} from "@/lib/places/discounts";
import {
  formatCoordinates,
  formatOpeningHours,
  formatPriceRange,
} from "@/lib/places/formatters";
import type { PlaceDetails as PlaceDetailsData } from "@/types/place";

interface PlaceDetailsProps {
  place: PlaceDetailsData;
  onClose?: () => void;
  /** Optional action slot (e.g., future "Add to Hangout" button). */
  actions?: ReactNode;
  className?: string;
}

export function PlaceDetails({
  place,
  onClose,
  actions,
  className = "",
}: PlaceDetailsProps) {
  const categoryStyle = getCategoryMarkerStyle(place.category);
  const priceLabel = formatPriceRange(place.estimatedPriceRange);
  const formattedHours = formatOpeningHours(place.openingHours);
  const discountBadge = getDiscountBadgeLabel(place);
  const discountValidUntil = formatDiscountValidUntil(place.discountValidUntil);
  const isSampleRecord = place.tags.includes("sample-dataset");
  const displayTags = place.tags.filter((tag) => tag !== "sample-dataset");

  return (
    <article
      aria-label={`Details for ${place.name}`}
      className={`flex flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white text-zinc-900 shadow-lg dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100 ${className}`}
    >
      <div className="flex items-start justify-between gap-3 border-b border-zinc-200/80 px-4 py-3.5 dark:border-zinc-800/80">
        <div className="min-w-0 space-y-1.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${categoryStyle.badgeClass}`}
            >
              {categoryStyle.label}
            </span>
            {discountBadge && (
              <span className="inline-flex items-center rounded-full bg-emerald-600 px-2.5 py-0.5 text-xs font-semibold text-white">
                {discountBadge}
              </span>
            )}
            {isSampleRecord && (
              <span className="inline-flex items-center rounded-full border border-zinc-200 bg-zinc-100 px-2 py-0.5 text-[11px] font-medium text-zinc-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
                Sample data
              </span>
            )}
          </div>
          <h2 className="text-lg font-semibold leading-snug tracking-tight text-zinc-900 dark:text-zinc-50">
            {place.name}
          </h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            {place.city.name}, {place.city.state}
          </p>
        </div>

        {onClose && (
          <button
            type="button"
            onClick={onClose}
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
        )}
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
        {place.images.length > 0 ? (
          <div className="flex gap-2 overflow-x-auto pb-1">
            {place.images.map((src, index) => (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                key={`${place.id}-img-${index}`}
                src={src}
                alt={`${place.name} photo ${index + 1}`}
                loading="lazy"
                className="h-32 w-48 shrink-0 rounded-xl border border-zinc-200 object-cover dark:border-zinc-800"
              />
            ))}
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-zinc-200 bg-zinc-50 px-3 py-2.5 text-xs text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900/50 dark:text-zinc-400">
            No photos available yet.
          </div>
        )}

        {discountBadge && (
          <section
            aria-label="Available discount"
            className="rounded-xl border border-emerald-200 bg-emerald-50/80 px-3.5 py-3 dark:border-emerald-900/60 dark:bg-emerald-950/40"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-900 dark:text-emerald-200">
                <span className="rounded-full bg-emerald-600 px-2 py-0.5 text-[11px] font-bold text-white">
                  {discountBadge}
                </span>
                <span>Special Discount</span>
              </span>
              {discountValidUntil && (
                <span className="text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                  Valid until {discountValidUntil}
                </span>
              )}
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-emerald-900/90 dark:text-emerald-200/90">
              {place.discountDetails?.trim() ||
                "Discount available at this place."}
            </p>
          </section>
        )}

        <section className="space-y-1">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            About
          </h3>
          {place.description ? (
            <p className="text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
              {place.description}
            </p>
          ) : (
            <p className="text-sm italic text-zinc-500 dark:text-zinc-400">
              No description available yet.
            </p>
          )}
        </section>

        <dl className="space-y-3 border-t border-zinc-200/80 pt-3 text-sm dark:border-zinc-800/80">
          <div>
            <dt className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
              Address
            </dt>
            <dd className="mt-0.5 text-zinc-800 dark:text-zinc-200">
              {place.address}
            </dd>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <dt className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                Estimated Price
              </dt>
              <dd className="mt-0.5 text-zinc-800 dark:text-zinc-200">
                {priceLabel ?? (
                  <span className="text-zinc-500 dark:text-zinc-400">
                    Not specified
                  </span>
                )}
              </dd>
            </div>

            <div>
              <dt className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                Coordinates
              </dt>
              <dd className="mt-0.5 font-mono text-xs text-zinc-700 dark:text-zinc-300">
                {formatCoordinates(place.latitude, place.longitude)}
              </dd>
            </div>
          </div>

          <div>
            <dt className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
              Opening Hours
            </dt>
            <dd className="mt-0.5 text-zinc-800 dark:text-zinc-200">
              {formattedHours === null ? (
                <span className="text-zinc-500 dark:text-zinc-400">
                  Not available
                </span>
              ) : typeof formattedHours === "string" ? (
                formattedHours
              ) : (
                <ul className="mt-1 space-y-1 text-xs">
                  {formattedHours.map((entry) => (
                    <li
                      key={entry.day}
                      className="flex items-center justify-between gap-2"
                    >
                      <span className="text-zinc-500 dark:text-zinc-400">
                        {entry.day}
                      </span>
                      <span className="font-medium text-zinc-800 dark:text-zinc-200">
                        {entry.hours}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </dd>
          </div>
        </dl>

        {displayTags.length > 0 && (
          <section className="border-t border-zinc-200/80 pt-3 dark:border-zinc-800/80">
            <h3 className="mb-2 text-xs font-medium text-zinc-500 dark:text-zinc-400">
              Tags
            </h3>
            <div className="flex flex-wrap gap-1.5">
              {displayTags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-md bg-zinc-100 px-2 py-0.5 text-xs text-zinc-700 dark:bg-zinc-900 dark:text-zinc-300"
                >
                  #{tag}
                </span>
              ))}
            </div>
          </section>
        )}
      </div>

      {(actions || onClose) && (
        <div className="flex items-center justify-between gap-2 border-t border-zinc-200/80 bg-zinc-50/80 px-4 py-2.5 dark:border-zinc-800/80 dark:bg-zinc-900/60">
          <div className="flex-1">{actions}</div>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-300 dark:hover:bg-zinc-800"
            >
              Back to map
            </button>
          )}
        </div>
      )}
    </article>
  );
}
