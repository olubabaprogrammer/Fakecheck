import { Card } from "@/components/ui/Card";
import { AlertCircleIcon, CheckCircleIcon } from "@/components/ui/Icons";
import {
  validateVerification,
  type DocumentKind,
  type VerificationField,
  type VerificationValues,
} from "@/lib/verification";

const items: { label: string; field?: VerificationField; kind?: DocumentKind }[] = [
  { label: "Business details", field: "companyName" },
  { label: "CAC number", field: "cacNumber" },
  { label: "CAC certificate", kind: "CAC_CERTIFICATE" },
  { label: "Tax ID", field: "tinNumber" },
  { label: "NAFDAC number", field: "nafdacNumber" },
  { label: "NAFDAC certificate", kind: "NAFDAC_CERTIFICATE" },
  { label: "Phone", field: "phone" },
  { label: "Address", field: "address" },
];

/** What is still missing. Done means it would pass the check on submit. */
export function Checklist({
  values,
  storedKinds,
}: {
  values: VerificationValues;
  storedKinds: DocumentKind[];
}) {
  const errors = validateVerification(values, "submit");
  const states = items.map((item) => ({
    label: item.label,
    done: item.kind
      ? storedKinds.includes(item.kind)
      : item.field !== undefined && !errors[item.field],
  }));
  const done = states.filter((item) => item.done).length;

  return (
    <Card title="What you need" description={`${done} of ${items.length} complete`}>
      <ul className="grid gap-x-8 gap-y-3 sm:grid-cols-2">
        {states.map((item) => (
          <li
            key={item.label}
            className="flex items-center justify-between gap-3 text-[15px] text-ink"
          >
            <span>{item.label}</span>
            <span
              className={`inline-flex items-center gap-1.5 text-sm font-medium ${
                item.done ? "text-moss-text" : "text-amber-text"
              }`}
            >
              {item.done ? (
                <CheckCircleIcon className="h-4 w-4 shrink-0" />
              ) : (
                <AlertCircleIcon className="h-4 w-4 shrink-0" />
              )}
              {item.done ? "Done" : "Missing"}
            </span>
          </li>
        ))}
      </ul>
    </Card>
  );
}
