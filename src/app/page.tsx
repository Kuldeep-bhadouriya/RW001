import Link from "next/link";

export default function Home() {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-4 py-14 sm:px-6 sm:py-20">
      <section className="max-w-3xl space-y-6">
        <span className="inline-flex items-center rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-medium text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/50 dark:text-amber-300">
          Starting in Gwalior, Madhya Pradesh, India
        </span>

        <h1 className="text-4xl font-bold tracking-tight text-zinc-900 sm:text-5xl dark:text-zinc-50">
          A real-life experience platform for Gwalior.
        </h1>

        <p className="text-lg leading-relaxed text-zinc-600 dark:text-zinc-400">
          Discover the city beyond feeds and lists. Explore Gwalior spatially
          on an interactive city map and turn ideas into real-world hangouts
          with friends.
        </p>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <Link
            href="/map"
            className="inline-flex items-center justify-center rounded-xl bg-zinc-900 px-5 py-3 text-sm font-medium text-white transition-colors hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-zinc-200"
          >
            Open City Map
          </Link>
          <Link
            href="/planner"
            className="inline-flex items-center justify-center rounded-xl border border-zinc-300 bg-white px-5 py-3 text-sm font-medium text-zinc-800 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
          >
            Open Hangout Planner
          </Link>
        </div>
      </section>

      <section className="mt-14 grid gap-6 sm:grid-cols-2">
        <Link
          href="/map"
          className="group rounded-2xl border border-zinc-200 bg-white p-6 shadow-xs transition-all hover:border-zinc-300 hover:shadow-sm dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-zinc-700"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400">
              Module 01
            </span>
            <span className="text-xs font-medium text-zinc-400 transition-transform group-hover:translate-x-0.5 dark:text-zinc-500">
              View placeholder →
            </span>
          </div>
          <h2 className="mt-3 text-xl font-semibold text-zinc-900 dark:text-zinc-50">
            Interactive City Map
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
            Explore Gwalior’s neighborhoods, landmarks, and local hangouts on a
            fast, interactive map powered by MapLibre GL JS.
          </p>
        </Link>

        <Link
          href="/planner"
          className="group rounded-2xl border border-zinc-200 bg-white p-6 shadow-xs transition-all hover:border-zinc-300 hover:shadow-sm dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-zinc-700"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400">
              Module 02
            </span>
            <span className="text-xs font-medium text-zinc-400 transition-transform group-hover:translate-x-0.5 dark:text-zinc-500">
              View placeholder →
            </span>
          </div>
          <h2 className="mt-3 text-xl font-semibold text-zinc-900 dark:text-zinc-50">
            Local Hangout Planner
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
            Put together real-life outings, stops, and meetups around the city
            in one shared, structured plan.
          </p>
        </Link>
      </section>
    </div>
  );
}
