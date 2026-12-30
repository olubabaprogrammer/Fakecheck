"use client";

import { useState, useTransition, type FormEvent } from "react";

import { saveVerification } from "@/app/brand/verification/actions";
import { Checklist } from "@/app/brand/verification/checklist";
import { DocumentField, DocumentView } from "@/app/brand/verification/document-field";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { FormField, inputClassName } from "@/components/ui/FormField";
import {
  DOCUMENT_KINDS,
  hasVerificationErrors,
  validateVerification,
  VERIFICATION_FIELDS,
  type DocumentInfo,
  type VerificationErrors,
  type VerificationField,
  type VerificationValues,
} from "@/lib/verification";

const fields: Record<
  VerificationField,
  { label: string; hint: string; type?: string; autoComplete?: string }
> = {
  companyName: {
    label: "Company registered name",
    hint: "Exactly as written on your CAC certificate.",
    autoComplete: "organization",
  },
  cacNumber: {
    label: "CAC registration number",
    hint: "The number on your CAC certificate, for example RC 123456.",
  },
  tinNumber: {
    label: "Tax ID (TIN)",
    hint: "Your company's tax identification number.",
  },
  nafdacNumber: {
    label: "NAFDAC registration number",
    hint: "The number on your NAFDAC certificate.",
  },
  phone: {
    label: "Phone number",
    hint: "A number the regulator can reach you on.",
    type: "tel",
    autoComplete: "tel",
  },
  address: {
    label: "Office address",
    hint: "Street, city and state. At least 10 characters.",
    autoComplete: "street-address",
  },
  website: {
    label: "Website or social page (optional)",
    hint: "The full link, starting with https://.",
    type: "url",
    autoComplete: "url",
  },
};

/**
 * `editable` is a draft that can be submitted, `locked` is under review and
 * `approved` can be switched to editing and saves at once.
 */
export type VerificationMode = "editable" | "locked" | "approved";

export function VerificationForm({
  initialValues,
  initialDocuments,
  mode,
}: {
  initialValues: VerificationValues;
  initialDocuments: DocumentInfo[];
  mode: VerificationMode;
}) {
  const [values, setValues] = useState(initialValues);
  const [documents, setDocuments] = useState(initialDocuments);
  // What the server has, to go back to when an update is cancelled.
  const [saved, setSaved] = useState(initialValues);
  const [updating, setUpdating] = useState(false);
  const [errors, setErrors] = useState<VerificationErrors>({});
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [uploading, setUploading] = useState(0);
  const [pending, startTransition] = useTransition();

  const complete =
    !hasVerificationErrors(validateVerification(values, "submit")) &&
    DOCUMENT_KINDS.every((kind) => documents.some((item) => item.kind === kind));

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const submitter = (event.nativeEvent as SubmitEvent)
      .submitter as HTMLButtonElement | null;
    const intent =
      mode === "approved"
        ? "update"
        : submitter?.value === "submit"
          ? "submit"
          : "draft";

    const found = validateVerification(values, intent === "draft" ? "draft" : "submit");
    setErrors(found);
    if (hasVerificationErrors(found)) {
      setMessage({ ok: false, text: "Please check the marked fields." });
      return;
    }

    const formData = new FormData();
    formData.set("intent", intent);
    for (const field of VERIFICATION_FIELDS) formData.set(field, values[field]);

    setMessage(null);
    startTransition(async () => {
      try {
        const result = await saveVerification(formData);
        setErrors(result.errors);
        setMessage({ ok: result.ok, text: result.message });
        if (result.ok) {
          setSaved(values);
          setUpdating(false);
        }
      } catch {
        setMessage({ ok: false, text: "Could not save. Please try again." });
      }
    });
  }

  function stopUpdating() {
    setValues(saved);
    setErrors({});
    setMessage(null);
    setUpdating(false);
  }

  const checklist = (
    <Checklist values={values} storedKinds={documents.map((item) => item.kind)} />
  );
  const status = (
    <p
      role="status"
      className={`text-sm ${message?.ok ? "text-moss-text" : "text-terracotta-text"}`}
    >
      {message?.text}
    </p>
  );

  if (mode === "locked" || (mode === "approved" && !updating)) {
    return (
      <div className="mt-8 grid gap-6">
        {mode === "approved" ? (
          <div className="flex flex-wrap items-center gap-4">
            <Button
              type="button"
              onClick={() => {
                setMessage(null);
                setUpdating(true);
              }}
            >
              Update details
            </Button>
            {status}
          </div>
        ) : null}
        {checklist}
        <Card title="Company details">
          <dl className="grid gap-5 sm:grid-cols-2">
            {VERIFICATION_FIELDS.map((field) => (
              <div key={field} className="min-w-0">
                <dt className="text-[13px] text-muted-text">
                  {fields[field].label}
                </dt>
                <dd className="mt-1 text-[15px] break-words text-ink">
                  {values[field] || "-"}
                </dd>
              </div>
            ))}
          </dl>
        </Card>
        <Card title="Documents">
          <div className="grid gap-5 sm:grid-cols-2">
            {DOCUMENT_KINDS.map((kind) => (
              <DocumentView
                key={kind}
                kind={kind}
                document={documents.find((item) => item.kind === kind)}
              />
            ))}
          </div>
        </Card>
      </div>
    );
  }

  return (
    <form onSubmit={save} noValidate className="mt-8 grid gap-6">
      {mode === "approved" ? (
        <p className="rounded-xl border border-amber/30 bg-amber/15 p-4 text-[15px] text-ink">
          Changes apply immediately and the regulator will see that you updated
          your details after approval.
        </p>
      ) : null}
      {checklist}
      <Card title="Company details">
        <div className="grid gap-5 sm:grid-cols-2">
          {VERIFICATION_FIELDS.map((field) => (
            <FormField
              key={field}
              label={fields[field].label}
              htmlFor={field}
              hint={fields[field].hint}
              error={errors[field]}
            >
              <input
                id={field}
                name={field}
                type={fields[field].type ?? "text"}
                autoComplete={fields[field].autoComplete ?? "off"}
                maxLength={200}
                value={values[field]}
                onChange={(event) =>
                  setValues((old) => ({ ...old, [field]: event.target.value }))
                }
                aria-invalid={errors[field] ? true : undefined}
                className={inputClassName}
              />
            </FormField>
          ))}
        </div>
      </Card>

      <Card title="Documents">
        <div className="grid gap-5 sm:grid-cols-2">
          {DOCUMENT_KINDS.map((kind) => (
            <DocumentField
              key={kind}
              kind={kind}
              document={documents.find((item) => item.kind === kind)}
              onBusy={(busy) => setUploading((count) => count + (busy ? 1 : -1))}
              onStored={(document) =>
                setDocuments((old) => [
                  ...old.filter((item) => item.kind !== kind),
                  document,
                ])
              }
            />
          ))}
        </div>
      </Card>

      <div>
        <div className="flex flex-wrap gap-3">
          {mode === "approved" ? (
            <>
              <Button type="submit" disabled={!complete || pending || uploading > 0}>
                {pending ? "Saving..." : "Save changes"}
              </Button>
              <Button
                type="button"
                variant="secondary"
                disabled={pending || uploading > 0}
                onClick={stopUpdating}
              >
                Close
              </Button>
            </>
          ) : (
            <>
              <Button type="submit" value="draft" variant="secondary" disabled={pending}>
                Save draft
              </Button>
              <Button
                type="submit"
                value="submit"
                disabled={!complete || pending || uploading > 0}
              >
                Submit for review
              </Button>
            </>
          )}
        </div>
        {!complete ? (
          <p className="mt-3 text-sm text-muted-text">
            Fill in all required fields and upload both certificates
            {mode === "approved" ? " to save" : " to submit"}.
          </p>
        ) : null}
        <div className="mt-3">{status}</div>
      </div>
    </form>
  );
}
