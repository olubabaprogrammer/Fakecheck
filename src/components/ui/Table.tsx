import type { ReactNode } from "react";

export function Table({
  headers,
  children,
  empty,
}: {
  headers: ReactNode[];
  children?: ReactNode;
  empty?: string;
}) {
  if (!children) {
    return <p className="text-sm text-zinc-600">{empty ?? "Nothing to show."}</p>;
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead>
          <tr className="border-b border-zinc-200 text-xs uppercase tracking-wide text-zinc-500">
            {headers.map((header, index) => (
              <th key={index} className="px-3 py-2 font-medium">
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}
