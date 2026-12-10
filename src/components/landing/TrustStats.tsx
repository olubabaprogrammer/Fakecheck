export type LandingStat = {
  label: string;
  value: number;
};

export function TrustStats({ stats }: { stats: LandingStat[] }) {
  return (
    <ul className="space-y-2">
      {stats.map((stat) => (
        <li key={stat.label} className="space-y-1">
          <p>{stat.value.toLocaleString("en-NG")}</p>
          <p>{stat.label}</p>
        </li>
      ))}
    </ul>
  );
}

export function TrustStatsSkeleton() {
  return (
    <ul aria-hidden className="space-y-2">
      {[0, 1, 2, 3].map((item) => (
        <li key={item} />
      ))}
    </ul>
  );
}
