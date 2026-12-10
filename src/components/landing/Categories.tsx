const categories = ["DRINKS", "FOOD", "DRUGS", "SUPPLEMENTS"];

export function Categories() {
  return (
    <section
      aria-label="Product categories"
      className="border-b border-border bg-surface"
    >
      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-6 px-4 py-8 sm:px-6">
        <p className="text-xs font-medium uppercase tracking-[0.12em] text-muted-text">
          Supported categories
        </p>
        <ul className="flex flex-wrap items-center gap-x-8 gap-y-3 sm:gap-x-12">
          {categories.map((category) => (
            <li key={category}>
              <span className="cursor-default text-xs font-medium uppercase tracking-[0.12em] text-ink opacity-40 motion-safe:transition-opacity motion-safe:duration-300 hover:opacity-100">
                {category}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
