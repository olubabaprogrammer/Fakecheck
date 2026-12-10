import { Stat } from "@/components/ui/Stat";

export type LandingStat = {
  label: string;
  value: number;
};

export function TrustStats({ stats }: { stats: LandingStat[] }) {
  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
      {stats.map((stat) => (
        <Stat key={stat.label} label={stat.label} value={stat.value} />
      ))}
    </div>
  );
}

export function TrustStatsSkeleton() {
  return (
    <div aria-hidden className="grid grid-cols-2 gap-4 sm:grid-cols-4">
      {[0, 1, 2, 3].map((item) => (
        <div
          key={item}
          className="rounded-2xl border border-border bg-surface px-5 py-5 sm:px-6 sm:py-6"
        >
          <div className="h-11 w-20 rounded-md bg-muted motion-safe:animate-pulse sm:h-12" />
          <div className="mt-3 h-3 w-16 rounded bg-muted" />
        </div>
      ))}
    </div>
  );
}
