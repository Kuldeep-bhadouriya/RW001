import Link from "next/link";

export function Footer() {
  return (
    <footer className="border-t border-zinc-200/80 bg-white dark:border-zinc-800/80 dark:bg-zinc-950">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-6 text-sm text-zinc-500 sm:flex-row sm:px-6 dark:text-zinc-400">
        <p>Gwalior Experiences — Starting in Gwalior, Madhya Pradesh, India</p>
        <div className="flex items-center gap-5">
          <Link
            href="/map"
            className="transition-colors hover:text-zinc-900 dark:hover:text-zinc-100"
          >
            City Map
          </Link>
          <Link
            href="/planner"
            className="transition-colors hover:text-zinc-900 dark:hover:text-zinc-100"
          >
            Hangout Planner
          </Link>
        </div>
      </div>
    </footer>
  );
}
