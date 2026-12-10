export function SectionHeading({
  eyebrow,
  title,
  description,
  id,
  dark = false,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  id?: string;
  dark?: boolean;
}) {
  return (
    <div className="max-w-2xl">
      {eyebrow ? (
        <p
          className={`text-xs font-medium uppercase tracking-[0.12em] ${
            dark ? "text-background/60" : "text-muted-text"
          }`}
        >
          {eyebrow}
        </p>
      ) : null}
      <h2
        id={id}
        className={`mt-2.5 text-3xl font-light tracking-tight sm:text-4xl ${
          dark ? "text-background" : "text-ink"
        }`}
      >
        {title}
      </h2>
      {description ? (
        <p
          className={`mt-3 text-[15px] leading-relaxed sm:text-base ${
            dark ? "text-background/70" : "text-muted-text"
          }`}
        >
          {description}
        </p>
      ) : null}
    </div>
  );
}
