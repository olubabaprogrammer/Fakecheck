"use client";

import { useActionState, useState } from "react";

import { signUp } from "@/app/signup/actions";
import { Button } from "@/components/ui/Button";
import { FormField, inputClassName } from "@/components/ui/FormField";
import { AlertCircleIcon } from "@/components/ui/Icons";
import {
  hasSignupErrors,
  validateSignupInput,
  type SignupActionState,
  type SignupFormErrors,
  type SignupFormValues,
} from "@/lib/signup";

const initialState: SignupActionState = { errors: {}, message: null };

export function SignupForm() {
  const [state, formAction, pending] = useActionState(signUp, initialState);
  const [clientErrors, setClientErrors] = useState<SignupFormErrors>({});

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    const formData = new FormData(event.currentTarget);
    const values: SignupFormValues = {
      brandName: String(formData.get("brandName") ?? ""),
      email: String(formData.get("email") ?? ""),
      password: String(formData.get("password") ?? ""),
      confirmPassword: String(formData.get("confirmPassword") ?? ""),
    };

    const errors = validateSignupInput(values);
    setClientErrors(errors);

    if (hasSignupErrors(errors)) {
      event.preventDefault();
    }
  }

  const error = (field: keyof SignupFormErrors) =>
    clientErrors[field] ?? state.errors[field];

  return (
    <form action={formAction} onSubmit={handleSubmit} className="space-y-5">
      <FormField
        label="Brand name"
        htmlFor="brandName"
        error={error("brandName")}
      >
        <input
          id="brandName"
          name="brandName"
          type="text"
          required
          maxLength={60}
          placeholder="Demo Drinks"
          className={inputClassName}
        />
      </FormField>

      <FormField label="Email" htmlFor="email" error={error("email")}>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          className={inputClassName}
        />
      </FormField>

      <FormField
        label="Password"
        htmlFor="password"
        error={error("password")}
        hint="At least 8 characters."
      >
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
          className={inputClassName}
        />
      </FormField>

      <FormField
        label="Repeat password"
        htmlFor="confirmPassword"
        error={error("confirmPassword")}
      >
        <input
          id="confirmPassword"
          name="confirmPassword"
          type="password"
          autoComplete="new-password"
          required
          className={inputClassName}
        />
      </FormField>

      {state.message ? (
        <p className="flex items-center gap-1.5 text-sm text-terracotta-text">
          <AlertCircleIcon className="h-4 w-4 shrink-0" />
          <span>{state.message}</span>
        </p>
      ) : null}

      <Button type="submit" disabled={pending} trailingArrow={!pending} className="w-full">
        {pending ? "Creating account..." : "Create brand account"}
      </Button>
    </form>
  );
}
