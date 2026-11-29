"use client";

import { Suspense, useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { WorkspaceProvider } from "@/context/WorkspaceContext";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { Button } from "@/components/ui/Button";

type AuthState = "checking" | "authenticated" | "unavailable";

export function AuthShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [authState, setAuthState] = useState<AuthState>("checking");
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    if (pathname === "/login") return;

    let active = true;
    api
      .getAuthSession()
      .then((result) => {
        if (!active) return;
        if (result.authenticated) {
          setAuthState("authenticated");
        } else {
          const next = encodeURIComponent(pathname || "/");
          router.replace(`/login?next=${next}`);
        }
      })
      .catch(() => {
        if (active) setAuthState("unavailable");
      });

    return () => {
      active = false;
    };
  }, [pathname, retryCount, router]);

  if (pathname === "/login") return children;

  if (authState === "unavailable") {
    return (
      <main className="auth-loading" role="alert">
        <div className="auth-loading-card">
          <h1>Readi authentication is unavailable</h1>
          <p>Check that the local backend is running, then try again.</p>
          <Button
            onClick={() => {
              setAuthState("checking");
              setRetryCount((count) => count + 1);
            }}
          >
            Try again
          </Button>
        </div>
      </main>
    );
  }

  if (authState !== "authenticated") {
    return (
      <main className="auth-loading" role="status">
        <div className="auth-loading-card">Checking your sign-in…</div>
      </main>
    );
  }

  return (
    <WorkspaceProvider>
      <div className="relative z-10 flex min-h-screen flex-col">
        <Suspense
          fallback={
            <div className="h-[70px] border-b border-[rgba(28,25,23,0.09)]" />
          }
        >
          <Navbar />
        </Suspense>
        <main className="workspace-main flex-1">
          <Suspense
            fallback={
              <div className="loading-state" role="status">
                Preparing your workspace…
              </div>
            }
          >
            {children}
          </Suspense>
        </main>
        <Footer />
      </div>
    </WorkspaceProvider>
  );
}
