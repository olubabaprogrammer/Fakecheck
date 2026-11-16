export const MIN_BRAND_NAME_LENGTH = 2;
export const MAX_BRAND_NAME_LENGTH = 60;
export const MIN_PASSWORD_LENGTH = 8;

export type SignupFormValues = {
  brandName: string;
  email: string;
  password: string;
  confirmPassword: string;
};

export type SignupFormField =
  | "brandName"
  | "email"
  | "password"
  | "confirmPassword";

export type SignupFormErrors = Partial<Record<SignupFormField, string>>;

export type SignupActionState = {
  errors: SignupFormErrors;
  message: string | null;
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/**
 * The same rules run on the client (before the request) and on the server
 * (inside the server action). The server always has the final word.
 */
export function validateSignupInput(values: SignupFormValues): SignupFormErrors {
  const errors: SignupFormErrors = {};

  const brandName = values.brandName.trim();
  if (brandName.length < MIN_BRAND_NAME_LENGTH) {
    errors.brandName = `The brand name must be at least ${MIN_BRAND_NAME_LENGTH} characters.`;
  } else if (brandName.length > MAX_BRAND_NAME_LENGTH) {
    errors.brandName = `The brand name must be ${MAX_BRAND_NAME_LENGTH} characters or fewer.`;
  }

  const email = normalizeEmail(values.email);
  if (!email) {
    errors.email = "The email address is required.";
  } else if (!EMAIL_PATTERN.test(email)) {
    errors.email = "That does not look like an email address.";
  }

  if (!values.password) {
    errors.password = "The password is required.";
  } else if (values.password.length < MIN_PASSWORD_LENGTH) {
    errors.password = `The password must be at least ${MIN_PASSWORD_LENGTH} characters.`;
  }

  if (!values.confirmPassword) {
    errors.confirmPassword = "Repeat the password.";
  } else if (values.password !== values.confirmPassword) {
    errors.confirmPassword = "The two passwords do not match.";
  }

  return errors;
}

export function hasSignupErrors(errors: SignupFormErrors): boolean {
  return Object.keys(errors).length > 0;
}

/**
 * Email addresses are stored in lower case, so the same person cannot
 * create two accounts with the same address.
 */
export function normalizeEmail(value: string): string {
  return value.trim().toLowerCase();
}
