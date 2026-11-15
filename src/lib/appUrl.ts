export const DEFAULT_APP_URL = "http://localhost:3000";

/**
 * The public address of the app. Used to build the verification links that
 * are printed on the QR sheet and exported in the CSV.
 */
export function getAppUrl(): string {
  const value = process.env.NEXT_PUBLIC_APP_URL;
  const url = value && value.trim() ? value.trim() : DEFAULT_APP_URL;
  return url.replace(/\/+$/, "");
}

export function buildVerifyUrl(code: string): string {
  return `${getAppUrl()}/verify?code=${encodeURIComponent(code)}`;
}
