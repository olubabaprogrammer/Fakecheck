/**
 * The rules of the brand verification form. This file is used in the browser
 * too, so it must not import the Prisma client.
 */

export const VERIFICATION_FIELDS = [
  "companyName",
  "cacNumber",
  "tinNumber",
  "nafdacNumber",
  "phone",
  "address",
  "website",
] as const;

export type VerificationField = (typeof VERIFICATION_FIELDS)[number];
export type VerificationValues = Record<VerificationField, string>;
export type VerificationErrors = Partial<Record<VerificationField, string>>;

export const DOCUMENT_KINDS = ["CAC_CERTIFICATE", "NAFDAC_CERTIFICATE"] as const;
export type DocumentKind = (typeof DOCUMENT_KINDS)[number];

export const documentLabels: Record<DocumentKind, string> = {
  CAC_CERTIFICATE: "CAC certificate",
  NAFDAC_CERTIFICATE: "NAFDAC certificate",
};

/** What a list or a page may know about a document. Never the file itself. */
export type DocumentInfo = {
  id: string;
  kind: DocumentKind;
  filename: string;
  sizeBytes: number;
  uploadedAt: string;
};

export type BrandStatusValue =
  | "PENDING"
  | "APPROVED"
  | "REJECTED"
  | "NOT_SUBMITTED"
  | "NEEDS_INFO";

export const statusLabels: Record<BrandStatusValue, string> = {
  NOT_SUBMITTED: "Not submitted",
  PENDING: "Pending review",
  NEEDS_INFO: "More information needed",
  APPROVED: "Approved",
  REJECTED: "Rejected",
};

export function isEditableStatus(status: string): boolean {
  return (
    status === "NOT_SUBMITTED" || status === "NEEDS_INFO" || status === "REJECTED"
  );
}

const fieldNames: Record<VerificationField, string> = {
  companyName: "company name",
  cacNumber: "CAC number",
  tinNumber: "tax ID",
  nafdacNumber: "NAFDAC number",
  phone: "phone",
  address: "address",
  website: "website",
};

/** The names of the fields that differ, never what is in them. */
export function changedFieldNames(
  before: Partial<Record<VerificationField, string | null>>,
  after: VerificationValues,
): string[] {
  return VERIFICATION_FIELDS.filter(
    (field) => (before[field] ?? "").trim() !== after[field].trim(),
  ).map((field) => fieldNames[field]);
}

export function isDocumentKind(value: unknown): value is DocumentKind {
  return DOCUMENT_KINDS.includes(value as DocumentKind);
}

const MAX_LENGTH = 200;
const NUMBER_PATTERN = /^[\p{L}\p{N} /.\-]+$/u;
const PHONE_PATTERN = /^[0-9+() \-]+$/;
const CONTROL_CHARACTERS = /[\u0000-\u0009\u000b-\u001f\u007f]/;

const rules: Record<
  VerificationField,
  { name: string; min: number; required: boolean; pattern?: RegExp; allowed?: string }
> = {
  companyName: { name: "company name", min: 2, required: true },
  cacNumber: {
    name: "CAC number",
    min: 2,
    required: true,
    pattern: NUMBER_PATTERN,
    allowed: "letters, digits, spaces, / . and -",
  },
  tinNumber: {
    name: "tax ID",
    min: 2,
    required: true,
    pattern: NUMBER_PATTERN,
    allowed: "letters, digits, spaces, / . and -",
  },
  nafdacNumber: {
    name: "NAFDAC number",
    min: 2,
    required: true,
    pattern: NUMBER_PATTERN,
    allowed: "letters, digits, spaces, / . and -",
  },
  phone: {
    name: "phone number",
    min: 2,
    required: true,
    pattern: PHONE_PATTERN,
    allowed: "digits, spaces, + ( ) and -",
  },
  address: { name: "office address", min: 10, required: true },
  website: { name: "website", min: 0, required: false },
};

export function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

/**
 * Runs in the browser and on the server; the server has the final word. A
 * draft may be incomplete, but what is filled in has to be valid.
 */
export function validateVerification(
  values: VerificationValues,
  mode: "draft" | "submit",
): VerificationErrors {
  const errors: VerificationErrors = {};

  for (const field of VERIFICATION_FIELDS) {
    const rule = rules[field];
    const value = values[field].trim();

    if (!value) {
      if (mode === "submit" && rule.required) {
        errors[field] = `The ${rule.name} is required.`;
      }
      continue;
    }

    if (value.length > MAX_LENGTH) {
      errors[field] = `The ${rule.name} must be ${MAX_LENGTH} characters or fewer.`;
    } else if (CONTROL_CHARACTERS.test(value)) {
      errors[field] = `The ${rule.name} has characters that are not allowed.`;
    } else if (rule.pattern && !rule.pattern.test(value)) {
      errors[field] = `The ${rule.name} can only use ${rule.allowed}.`;
    } else if (mode === "submit" && value.length < rule.min) {
      errors[field] = `The ${rule.name} must be at least ${rule.min} characters.`;
    } else if (field === "website" && !isHttpUrl(value)) {
      errors[field] = "The website must start with http:// or https://.";
    }
  }

  return errors;
}

export function hasVerificationErrors(errors: VerificationErrors): boolean {
  return Object.keys(errors).length > 0;
}

export function formatFileSize(bytes: number): string {
  return bytes < 1024 * 1024
    ? `${Math.max(1, Math.round(bytes / 1024))} KB`
    : `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export const MAX_DOCUMENT_BYTES = 5 * 1024 * 1024;

const FILE_TYPES = [
  { mimeType: "application/pdf", extension: ".pdf", bytes: [0x25, 0x50, 0x44, 0x46] },
  { mimeType: "image/jpeg", extension: ".jpg", bytes: [0xff, 0xd8, 0xff] },
  { mimeType: "image/png", extension: ".png", bytes: [0x89, 0x50, 0x4e, 0x47] },
];

/** The type of a file by its first bytes. The name and declared type can lie. */
export function detectFileType(data: Uint8Array) {
  return (
    FILE_TYPES.find((type) =>
      type.bytes.every((byte, index) => data[index] === byte),
    ) ?? null
  );
}

/** A plain ASCII name with the extension of the real type. */
export function sanitizeFilename(name: string, extension: string): string {
  const base = (name.split(/[\\/]/).pop() ?? "")
    .replace(/\.[^.]*$/, "")
    .replace(/[^A-Za-z0-9 _-]+/g, "_")
    .trim()
    .slice(0, 80);

  return `${base || "document"}${extension}`;
}
