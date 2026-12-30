"use client";

import { useState } from "react";

import { AlertCircleIcon, CheckCircleIcon } from "@/components/ui/Icons";
import {
  documentLabels,
  formatFileSize,
  MAX_DOCUMENT_BYTES,
  type DocumentInfo,
  type DocumentKind,
} from "@/lib/verification";

const blockClassName = "min-w-0 rounded-xl border border-border bg-white/[0.03] p-4";

export function StoredDocument({
  kind,
  document,
}: {
  kind: DocumentKind;
  document?: DocumentInfo;
}) {
  if (!document) {
    return <p className="mt-2 text-[15px] text-muted-text">No file uploaded yet.</p>;
  }

  return (
    <p className="mt-2 text-[15px] break-words text-ink [overflow-wrap:anywhere]">
      {document.filename}{" "}
      <span className="text-sm text-muted-text">
        ({formatFileSize(document.sizeBytes)})
      </span>{" "}
      <a
        href={`/api/verification-documents/${document.id}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`Open ${documentLabels[kind]}`}
        className="font-medium underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ice"
      >
        Open
      </a>
    </p>
  );
}

export function DocumentView({
  kind,
  document,
}: {
  kind: DocumentKind;
  document?: DocumentInfo;
}) {
  return (
    <div className={blockClassName}>
      <h3 className="text-[15px] font-medium text-ink">{documentLabels[kind]}</h3>
      <StoredDocument kind={kind} document={document} />
    </div>
  );
}

/** Uploads as soon as a file is chosen; a new file replaces the old one. */
export function DocumentField({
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
  const [chosen, setChosen] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);

  async function upload(input: HTMLInputElement) {
    const file = input.files?.[0];
    if (!file) return;

    setChosen(file.name);
    setResult(null);
    if (file.size > MAX_DOCUMENT_BYTES) {
      setResult({ ok: false, text: "The file is larger than 5 MB." });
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
      const answer = await response.json();
      if (response.ok) {
        onStored(answer.document);
        setResult({
          ok: true,
          text: answer.unchanged ? "This file was already stored." : "Uploaded.",
        });
      } else {
        setResult({ ok: false, text: answer.error });
      }
    } catch {
      setResult({ ok: false, text: "The upload failed. Please try again." });
    } finally {
      input.value = "";
      setBusy(false);
      onBusy(false);
    }
  }

  return (
    <div className={blockClassName}>
      <h3 id={`${kind}-title`} className="text-[15px] font-medium text-ink">
        {documentLabels[kind]}
      </h3>
      <p id={`${kind}-hint`} className="mt-1 text-sm text-muted-text">
        PDF, JPG or PNG, up to 5 MB
      </p>
      <StoredDocument kind={kind} document={document} />

      <div className="relative mt-4">
        <input
          id={kind}
          type="file"
          accept="application/pdf,image/jpeg,image/png"
          disabled={busy}
          aria-labelledby={`${kind}-title ${kind}-button`}
          aria-describedby={`${kind}-hint ${kind}-result`}
          onChange={(event) => upload(event.currentTarget)}
          className="peer sr-only"
        />
        <label
          id={`${kind}-button`}
          htmlFor={kind}
          className="inline-flex min-h-11 cursor-pointer items-center justify-center rounded-xl border border-border bg-white/[0.08] px-4 py-2.5 text-sm font-medium text-ink peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ice peer-disabled:cursor-not-allowed peer-disabled:opacity-50 hover:bg-white/[0.14]"
        >
          {document ? "Replace" : "Choose file"}
        </label>
      </div>

      {chosen ? (
        <p className="mt-3 text-sm text-muted-text [overflow-wrap:anywhere]">
          Chosen file: {chosen}
        </p>
      ) : null}
      <p
        id={`${kind}-result`}
        role="status"
        className={`mt-1 flex items-center gap-1.5 text-sm ${
          busy ? "text-ink" : result?.ok ? "text-moss-text" : "text-terracotta-text"
        }`}
      >
        {busy ? (
          "Uploading..."
        ) : result ? (
          <>
            {result.ok ? (
              <CheckCircleIcon className="h-4 w-4 shrink-0" />
            ) : (
              <AlertCircleIcon className="h-4 w-4 shrink-0" />
            )}
            <span>{result.text}</span>
          </>
        ) : null}
      </p>
    </div>
  );
}
