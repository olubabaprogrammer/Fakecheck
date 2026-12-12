"use client";

import { useState } from "react";

export function HeroVerifyForm() {
  const [code, setCode] = useState("");

  return (
    <form
      action="/verify"
      method="get"
      onSubmit={(event) => {
        const input = event.currentTarget.elements.namedItem("code");

        if (input instanceof HTMLInputElement) {
          const normalized = input.value.trim().toUpperCase();
          input.value = normalized;
          setCode(normalized);
        }
      }}
      className="hero-form"
    >
      <label htmlFor="hero-code">Product code</label>
      <div className="hero-form__row">
        <input
          id="hero-code"
          name="code"
          type="text"
          value={code}
          onChange={(event) => setCode(event.target.value)}
          onBlur={(event) => setCode(event.target.value.trim().toUpperCase())}
          placeholder="7K2M9Q4P8X"
          autoComplete="off"
          autoCapitalize="characters"
          autoCorrect="off"
          spellCheck={false}
          required
          className="hero-form__input"
        />
        <button type="submit" className="hero-form__button">
          Verify
        </button>
      </div>
      <p className="hero-form__hint">
        Spaces are trimmed automatically. No account needed.
      </p>
    </form>
  );
}
