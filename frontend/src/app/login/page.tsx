"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { ReadiMark } from "@/components/ReadiMark";
import { Button } from "@/components/ui/Button";
import { api } from "@/lib/api";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [step, setStep] = useState<"email" | "code">("email");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function requestCode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const result = await api.requestEmailOtp(email.trim());
      setMessage(result.message);
      setStep("code");
    } catch (requestError: unknown) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Could not request a sign-in code.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function verifyCode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api.verifyEmailOtp(email.trim(), code.trim());
      const next = new URLSearchParams(window.location.search).get("next");
      let safeNext = "/";
      if (next) {
        try {
          const destination = new URL(next, window.location.origin);
          if (destination.origin === window.location.origin) {
            safeNext = `${destination.pathname}${destination.search}${destination.hash}`;
          }
        } catch {
          safeNext = "/";
        }
      }
      window.location.replace(safeNext);
    } catch (verifyError: unknown) {
      setError(
        verifyError instanceof Error
          ? verifyError.message
          : "Could not verify the sign-in code.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-panel" aria-labelledby="auth-title">
        <Link className="auth-brand" href="/" aria-label="Readi">
          <ReadiMark size={34} />
          <span>Readi</span>
        </Link>
        <p className="auth-eyebrow">PRIVATE WORKSPACE</p>
        <h1 id="auth-title">Sign in to Readi</h1>
        <p className="auth-description">
          Use your approved email address. We’ll send you a one-time sign-in
          code.
        </p>

        {step === "email" ? (
          <form className="auth-form" onSubmit={requestCode}>
            <label htmlFor="auth-email">Email address</label>
            <input
              id="auth-email"
              type="email"
              autoComplete="email"
              required
              maxLength={254}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="auth-input"
            />
            {error && <p className="auth-error" role="alert">{error}</p>}
            <Button type="submit" isLoading={busy} className="auth-submit">
              Email me a code
            </Button>
          </form>
        ) : (
          <form className="auth-form" onSubmit={verifyCode}>
            <p className="auth-message" role="status">{message}</p>
            <label htmlFor="auth-code">6-digit code</label>
            <input
              id="auth-code"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9]{6}"
              maxLength={6}
              required
              value={code}
              onChange={(event) =>
                setCode(event.target.value.replace(/\D/g, "").slice(0, 6))
              }
              className="auth-input auth-code-input"
            />
            {error && <p className="auth-error" role="alert">{error}</p>}
            <Button
              type="submit"
              isLoading={busy}
              disabled={code.length !== 6}
              className="auth-submit"
            >
              Verify and continue
            </Button>
            <button
              type="button"
              className="auth-change-email"
              onClick={() => {
                setStep("email");
                setCode("");
                setMessage("");
                setError("");
              }}
            >
              Use a different email
            </button>
          </form>
        )}
        <p className="auth-footnote">
          Sign-in codes expire after 10 minutes and can only be used once.
        </p>
      </section>
    </main>
  );
}
