import type { Metadata } from "next";
import { Suspense } from "react";
import "./globals.css";
import { WorkspaceProvider } from "@/context/WorkspaceContext";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";

export const metadata: Metadata = {
  title: "Readi — Evidence-first career studio",
  description:
    "See how your skills and experience match a role, understand the evidence behind the score, and decide what to build next.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="app-body antialiased min-h-screen flex flex-col relative">
        {/* Global ambient background video visible across all screens */}
        <div
          className="global-bg-shell pointer-events-none fixed inset-0 z-0 overflow-hidden"
          aria-hidden="true"
        >
          <video
            autoPlay
            loop
            muted
            playsInline
            poster="/landing/hero-poster.jpg"
            className="global-bg-video h-full w-full object-cover object-center opacity-100"
          >
            <source src="/landing/hero.mp4" type="video/mp4" />
          </video>
          {/* Subtle canvas tone wash keeping the background video completely crisp and unblurred */}
          <div className="absolute inset-0 bg-gradient-to-b from-transparent via-[#f8f6f1]/10 to-[#f8f6f1]/25 pointer-events-none" />
        </div>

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
      </body>
    </html>
  );
}
