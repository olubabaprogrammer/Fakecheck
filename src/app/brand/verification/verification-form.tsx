"use client";

import { useState, useTransition, type FormEvent } from "react";

import { saveVerification } from "@/app/brand/verification/actions";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { FormField, inputClassName } from "@/components/ui/FormField";
import {
  DOCUMENT_KINDS,
  hasVerificationErrors,
  MAX_DOCUMENT_BYTES,
  validateVerification,
  VERIFICATION_FIELDS,
  type DocumentInfo,
  type DocumentKind,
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

const documentLabels: Record<DocumentKind, string> = {
  CAC_CERTIFICATE: "CAC certificate",
  NAFDAC_CERTIFICATE: "NAFDAC certificate",
};

function formatSize(bytes: number): string {
  return bytes < 1024 * 1024
    ? `${Math.max(1, Math.round(bytes / 1024))} KB`
    : `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function VerificationForm({
  initialValues,
  initialDocuments,
  editable,
}: {
  initialValues: VerificationValues;
  initialDocuments: DocumentInfo[];
  editable: boolean;
}) {
  const [values, setValues] = useState(initialValues);
  const [documents, setDocuments] = useState(initialDocuments);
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
    const intent = submitter?.value === "submit" ? "submit" : "draft";

    const found = validateVerification(values, intent);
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
      } catch {
        setMessage({ ok: false, text: "Could not save. Please try again." });
      }
    });
  }

  if (!editable) {
    return (
      <div className="mt-8 grid gap-6">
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
              <div key={kind} className="min-w-0">
                <p className="text-[13px] text-muted-text">
                  {documentLabels[kind]}
                </p>
                <StoredDocument
                  document={documents.find((item) => item.kind === kind)}
                />
              </div>
            ))}
          </div>
        </Card>
      </div>
    );
  }

  return (
    <form onSubmit={save} noValidate className="mt-8 grid gap-6">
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
        </div>
        {!complete ? (
          <p className="mt-3 text-sm text-muted-text">
            Fill in all required fields and upload both certificates to submit.
          </p>
        ) : null}
        <p
          role="status"
          className={`mt-3 text-sm ${message?.ok ? "text-moss-text" : "text-terracotta-text"}`}
        >
          {message?.text}
        </p>
      </div>
    </form>
  );
}

function StoredDocument({ document }: { document?: DocumentInfo }) {
  if (!document) {
    return <p className="mt-1 text-[15px] text-ink">Not uploaded</p>;
  }

  return (
    <p className="mt-1 text-[15px] break-all text-ink">
      {document.filename}{" "}
      <span className="text-sm text-muted-text">
        ({formatSize(document.sizeBytes)})
      </span>{" "}
      <a
        href={`/api/verification-documents/${document.id}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`Open ${documentLabels[document.kind]}`}
        className="font-medium underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ice"
      >
        Open
      </a>
    </p>
  );
}

/** Uploads as soon as a file is chosen; a new file replaces the old one. */
function DocumentField({
  kind,
  document,
  onBusy,
  onStored,
}: {
  kind: DocumentKind;
  document?: DocumentInfo;
  onBusy: (busy: boolean) => void;
  onStored: (document: DocumentInfo) => void;
}) {
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  async function upload(input: HTMLInputElement) {
    const file = input.files?.[0];
    if (!file) return;

    setError(undefined);
    if (file.size > MAX_DOCUMENT_BYTES) {
      setError("The file is larger than 5 MB.");
      input.value = "";
      return;
    }

    const body = new FormData();
    body.set("kind", kind);
    body.set("file", file);

    setBusy(true);
    onBusy(true);
    try {
      const response = await fetch("/api/verification-documents", {
        method: "POST",
        body,
      });
      const result = await response.json();
      if (response.ok) onStored(result.document);
      else setError(result.error);
    } catch {
      setError("The upload failed. Please try again.");
    } finally {
      input.value = "";
      setBusy(false);
      onBusy(false);
    }
  }

  return (
    <div className="min-w-0">
      <FormField
        label={documentLabels[kind]}
        htmlFor={kind}
        hint="PDF, JPG or PNG, 5 MB at most. A new file replaces the old one."
        error={error}
      >
        <input
          id={kind}
          type="file"
          accept="application/pdf,image/jpeg,image/png"
          disabled={busy}
          onChange={(event) => upload(event.currentTarget)}
          className={`${inputClassName} min-w-0 file:mr-3 file:rounded-lg file:border-0 file:bg-white/10 file:px-3 file:py-1 file:text-sm file:text-ink`}
        />
      </FormField>
      {busy ? (
        <p role="status" className="mt-1 text-sm text-muted-text">
          Uploading...
        </p>
      ) : (
        <StoredDocument document={document} />
      )}
    </div>
  );
}
