import type { ReactNode } from "react";

export function PageShell({
  title,
  description,
  breadcrumb,
  actions,
  children,
}: {
  title: string;
  description?: string;
  breadcrumb?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 md:py-16">
      {breadcrumb ? (
        <nav aria-label="Breadcrumb" className="mb-4 text-sm text-muted-text">
          {breadcrumb}
        </nav>
      ) : null}
      <div className="flex flex-wrap items-end justify-between gap-6 border-b border-border pb-7">
        <div className="max-w-2xl">
          <h1 className="text-3xl font-normal tracking-[-0.03em] text-ink sm:text-4xl">
            {title}
          </h1>
          {description ? (
            <p className="mt-2.5 text-[15px] leading-relaxed text-muted-text sm:text-base">
              {description}
            </p>
          ) : null}
        </div>
        {actions ? <div className="flex flex-wrap items-center gap-3">{actions}</div> : null}
      </div>
      <div className="mt-8 sm:mt-10">{children}</div>
    </main>
  );
}
