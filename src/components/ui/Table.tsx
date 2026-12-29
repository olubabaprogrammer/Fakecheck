import { Children, type ReactNode } from "react";

export function Table({
  headers,
  children,
  empty,
}: {
  headers: ReactNode[];
  children?: ReactNode;
  empty?: string;
}) {
  if (Children.count(children) === 0) {
    return (
      <p className="py-4 text-[15px] text-muted-text">
        {empty ?? "Nothing to show."}
      </p>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-left text-[15px]">
        <thead>
          <tr className="border-b border-border text-xs font-medium text-muted-text">
            {headers.map((header, index) => (
              <th key={index} className="px-4 py-3 font-medium whitespace-nowrap">
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-border">{children}</tbody>
      </table>
    </div>
  );
}
