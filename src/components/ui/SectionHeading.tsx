export function SectionHeading({
  eyebrow,
  title,
  description,
  id,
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
        <p className="text-sm font-medium text-ice">{eyebrow}</p>
      ) : null}
      <h2
        id={id}
        className="mt-1.5 text-2xl font-normal tracking-[-0.025em] text-ink sm:text-3xl"
      >
        {title}
      </h2>
      {description ? (
        <p className="mt-2.5 text-[15px] leading-relaxed text-muted-text sm:text-base">
          {description}
        </p>
      ) : null}
    </div>
  );
}
