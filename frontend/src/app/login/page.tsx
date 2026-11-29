"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { ReadiMark } from "@/components/ReadiMark";
import { Button } from "@/components/ui/Button";
import { api, DemoUser } from "@/lib/api";
import {
  ShieldCheck,
  Zap,
  ArrowRight,
  Code2,
  Terminal,
  BrainCircuit,
  Layout,
  Mail,
  ChevronDown,
} from "lucide-react";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [step, setStep] = useState<"email" | "code">("email");
  const [busy, setBusy] = useState(false);
  const [activeSigningEmail, setActiveSigningEmail] = useState<string | null>(
    null,
  );
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [showManualOtp, setShowManualOtp] = useState(false);
  const [demoUsers, setDemoUsers] = useState<DemoUser[]>([]);

  function getSafeDestination(): string {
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
    return safeNext;
  }

  async function handleDemoLogin(userEmail: string, profileId?: string | null) {
    setBusy(true);
    setActiveSigningEmail(userEmail);
    setError("");
    try {
      await api.demoLogin(userEmail.trim());
      if (profileId && typeof window !== "undefined") {
        try {
          localStorage.setItem("readi_active_profile_id", profileId);
        } catch {
          // ignore localStorage quirks
        }
      }
      window.location.replace(getSafeDestination());
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not complete demo auto-sign.",
      );
      setBusy(false);
      setActiveSigningEmail(null);
    }
  }

  useEffect(() => {
    // Load dynamic demo users list
    api
      .getDemoUsers()
      .then((users) => setDemoUsers(users))
      .catch(() => {
        // Fallback default demo users if offline or network glitch
        setDemoUsers([
          {
            id: "evaluator",
            name: "Lead Evaluator",
            email: "evaluator@readi.dev",
            role: "Evaluator / Judge",
            headline: "Full Workspace Evaluation Access",
            description:
              "Full access to evaluate all candidate profiles, run multi-JD analyses, and test custom uploads.",
            is_evaluator: true,
          },
          {
            id: "aarav",
            name: "Aarav Sharma",
            email: "aarav.sharma@example.edu",
            role: "CS Student (Weak Proof)",
            headline: "Final-Year Computer Science Student",
            description:
              "Compelling buzzword skills list with only 1 toy project — demonstrates Readi evidence skepticism.",
            is_evaluator: false,
            profile_id: "preset-aarav-sharma",
          },
          {
            id: "meera",
            name: "Meera Nair",
            email: "meera.nair@example.com",
            role: "Proven Full-Stack Builder",
            headline: "Full-Stack Developer & Open Source Contributor",
            description:
              "3 verified repositories, internship, and test harness — earns verified high readiness score.",
            is_evaluator: false,
            profile_id: "preset-meera-nair",
          },
          {
            id: "priya",
            name: "Priya Patel",
            email: "priya.patel@example.edu",
            role: "AI & Data Science Specialist",
            headline: "Data Science & Machine Learning Student",
            description:
              "Strong predictive modeling and vision projects — tests specialized domain taxonomy matching.",
            is_evaluator: false,
            profile_id: "preset-priya-patel",
          },
          {
            id: "rohan",
            name: "Rohan Verma",
            email: "rohan.verma@example.com",
            role: "Junior DevOps & Cloud Engineer",
            headline: "Junior DevOps & Cloud Infrastructure Builder",
            description:
              "Docker, Kubernetes, and CI/CD pipelines — non-traditional transition into infrastructure.",
            is_evaluator: false,
            profile_id: "preset-rohan-verma",
          },
          {
            id: "ananya",
            name: "Ananya Sen",
            email: "ananya.sen@example.com",
            role: "Frontend & UI Product Engineer",
            headline: "Frontend & UI Product Engineer | Design Systems",
            description:
              "Accessible component design system, Next.js, and TypeScript — generates focused backend roadmap.",
            is_evaluator: false,
            profile_id: "preset-ananya-sen",
          },
        ]);
      });

    // Check URL for automatic sign-in trigger (?auto=true or ?auto=evaluator)
    const params = new URLSearchParams(window.location.search);
    const autoParam = params.get("auto");
    if (
      autoParam === "true" ||
      autoParam === "evaluator" ||
      autoParam === "demo"
    ) {
      handleDemoLogin("evaluator@readi.dev");
    }
  }, []);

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
      window.location.replace(getSafeDestination());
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

  const evaluatorUser = demoUsers.find((u) => u.is_evaluator) || {
    id: "evaluator",
    name: "Lead Evaluator",
    email: "evaluator@readi.dev",
    role: "Evaluator / Judge",
    headline: "Full Workspace Evaluation Access",
    description:
      "Full access to evaluate all candidate profiles, run multi-JD analyses, and test custom uploads.",
    is_evaluator: true,
  };
  const candidateUsers = demoUsers.filter((u) => !u.is_evaluator);

  const getPersonaIcon = (id: string) => {
    switch (id) {
      case "aarav":
        return <Code2 className="w-4 h-4 text-[#96601b]" />;
      case "meera":
        return <ShieldCheck className="w-4 h-4 text-[#2f5d50]" />;
      case "priya":
        return <BrainCircuit className="w-4 h-4 text-[#355348]" />;
      case "rohan":
        return <Terminal className="w-4 h-4 text-[#57534e]" />;
      case "ananya":
        return <Layout className="w-4 h-4 text-[#2f5d50]" />;
      default:
        return <Zap className="w-4 h-4 text-[#2f5d50]" />;
    }
  };

  return (
    <main className="auth-page">
      <section
        className="auth-panel !w-full !max-w-[580px]"
        aria-labelledby="auth-title"
      >
        <Link className="auth-brand" href="/" aria-label="Readi">
          <ReadiMark size={34} />
          <span>Readi</span>
        </Link>
        <p className="auth-eyebrow">LIVE EVALUATION & DEMO WORKSPACE</p>
        <h1 id="auth-title">Sign in to Readi</h1>
        <p className="auth-description">
          One-click instant auto-sign for judges and evaluators, or test
          calibrated candidate personas.
        </p>

        {error && (
          <div
            className="p-3 mb-4 text-xs rounded-xl bg-[#c2410c]/10 border border-[#c2410c]/20 text-[#c2410c] font-medium"
            role="alert"
          >
            {error}
          </div>
        )}

        {/* Primary 1-Click Evaluator Auto-Sign Button */}
        <div className="mb-6 p-4 rounded-2xl bg-[#2f5d50]/[0.06] border border-[#2f5d50]/20 flex flex-col gap-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-mono uppercase tracking-wider text-[#2f5d50] font-bold inline-flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5 fill-[#2f5d50]" /> Instant 1-Click
              Access
            </span>
            <span className="text-[10px] font-medium text-[#78716c] bg-white/70 px-2 py-0.5 rounded-full border border-[rgba(28,25,23,0.08)]">
              Recommended for Judges
            </span>
          </div>

          <Button
            type="button"
            isLoading={busy && activeSigningEmail === evaluatorUser.email}
            onClick={() => handleDemoLogin(evaluatorUser.email, null)}
            className="w-full !h-12 !bg-[#2f5d50] hover:!bg-[#244b40] !text-[#f8f6f1] !font-medium text-sm flex items-center justify-center gap-2 shadow-sm rounded-xl"
          >
            <ShieldCheck className="w-4 h-4" />
            Sign in as {evaluatorUser.name} ({evaluatorUser.role})
            <ArrowRight className="w-4 h-4 ml-1" />
          </Button>
          <p className="text-[11px] text-[#57534e] leading-snug">
            {evaluatorUser.description}
          </p>
        </div>

        {/* Demo Personas Grid */}
        <div className="mb-6">
          <div className="flex items-center justify-between mb-2.5">
            <span className="text-[11px] font-mono uppercase tracking-wider text-[#78716c] font-semibold">
              Or sign in as candidate persona:
            </span>
            <span className="text-[10px] font-mono text-[#a8a29e]">
              5 calibrated profiles
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {candidateUsers.map((candidate) => {
              const isSigning = busy && activeSigningEmail === candidate.email;
              return (
                <button
                  key={candidate.id}
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    handleDemoLogin(candidate.email, candidate.profile_id)
                  }
                  className={`text-left p-3 rounded-xl border border-[rgba(28,25,23,0.08)] bg-white/80 hover:bg-white hover:border-[#2f5d50]/40 hover:shadow-sm transition-all flex flex-col justify-between gap-1 group ${
                    isSigning ? "ring-2 ring-[#2f5d50] opacity-80" : ""
                  }`}
                >
                  <div className="flex items-start justify-between gap-1.5 w-full">
                    <div className="flex items-center gap-2">
                      <span className="p-1 rounded-md bg-[#f4f1ea] border border-[rgba(28,25,23,0.05)]">
                        {getPersonaIcon(candidate.id)}
                      </span>
                      <div>
                        <div className="font-semibold text-xs text-[#1c1917] group-hover:text-[#2f5d50] transition-colors leading-tight">
                          {candidate.name}
                        </div>
                        <div className="text-[10px] font-mono text-[#78716c] leading-tight">
                          {candidate.role}
                        </div>
                      </div>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 text-[#a8a29e] group-hover:text-[#2f5d50] group-hover:translate-x-0.5 transition-all mt-0.5 flex-shrink-0" />
                  </div>
                  <p className="text-[10px] text-[#57534e] line-clamp-2 mt-1 leading-relaxed">
                    {candidate.description}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Optional Manual OTP Toggle */}
        <div className="border-t border-[rgba(28,25,23,0.08)] pt-4 mt-2">
          <button
            type="button"
            onClick={() => setShowManualOtp(!showManualOtp)}
            className="w-full text-center text-xs font-mono text-[#78716c] hover:text-[#1c1917] flex items-center justify-center gap-1.5 py-1"
          >
            <Mail className="w-3.5 h-3.5 text-[#78716c]" />
            {showManualOtp
              ? "Hide manual email code sign-in"
              : "Or sign in with custom email code"}
            <ChevronDown
              className={`w-3.5 h-3.5 transition-transform ${showManualOtp ? "rotate-180" : ""}`}
            />
          </button>

          {showManualOtp && (
            <div className="mt-4 pt-3 border-t border-dashed border-[rgba(28,25,23,0.08)]">
              {step === "email" ? (
                <form className="auth-form" onSubmit={requestCode}>
                  <label htmlFor="auth-email">Approved email address</label>
                  <input
                    id="auth-email"
                    type="email"
                    autoComplete="email"
                    required
                    maxLength={254}
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    className="auth-input"
                    placeholder="you@company.com"
                  />
                  <Button
                    type="submit"
                    isLoading={busy}
                    className="auth-submit"
                  >
                    Email me a 6-digit code
                  </Button>
                </form>
              ) : (
                <form className="auth-form" onSubmit={verifyCode}>
                  <p className="auth-message" role="status">
                    {message}
                  </p>
                  <label htmlFor="auth-code">6-digit verification code</label>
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
            </div>
          )}
        </div>

        <p className="auth-footnote">
          Instant evaluator access &amp; demo candidate sessions persist for 7
          days.
        </p>
      </section>
    </main>
  );
}
