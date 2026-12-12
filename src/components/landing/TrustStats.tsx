export type LandingStat = {
  label: string;
  value: number;
};

export function TrustStats({ stats }: { stats: LandingStat[] }) {
  return (
    <ul className="live-counts__grid">
      {stats.map((stat) => (
        <li key={stat.label} className="live-counts__stat">
          <p className="landing-eyebrow live-counts__label">{stat.label}</p>
          <p className="live-counts__value">
            {stat.value.toLocaleString("en-NG")}
          </p>
        </li>
      ))}
    </ul>
  );
}

export function TrustStatsSkeleton() {
  return (
    <ul aria-hidden className="live-counts__grid live-counts__grid--skeleton">
      {[0, 1, 2, 3].map((item) => (
        <li key={item} className="live-counts__stat">
          <span className="live-counts__skeleton-label" />
          <span className="live-counts__skeleton-value" />
        </li>
      ))}
    </ul>
  );
}
