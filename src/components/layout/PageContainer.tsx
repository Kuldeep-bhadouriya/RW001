import type { ReactNode } from "react";

interface PageContainerProps {
  title: string;
  description?: string;
  badge?: string;
  children: ReactNode;
}

export function PageContainer({
  title,
  description,
  badge,
  children,
}: PageContainerProps) {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 py-10 sm:px-6 sm:py-12">
      <div className="mb-8 space-y-2">
        {badge && (
          <span className="inline-block rounded-full bg-amber-100 px-3 py-1 text-xs font-medium text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
            {badge}
          </span>
        )}
        <h1 className="text-3xl font-bold tracking-tight text-zinc-900 sm:text-4xl dark:text-zinc-50">
          {title}
        </h1>
        {description && (
          <p className="max-w-2xl text-base leading-relaxed text-zinc-600 dark:text-zinc-400">
            {description}
          </p>
        )}
      </div>
      <div className="flex flex-1 flex-col">{children}</div>
    </div>
  );
}
