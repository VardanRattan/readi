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
      <body className="app-body antialiased min-h-screen flex flex-col">
        <WorkspaceProvider>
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
        </WorkspaceProvider>
      </body>
    </html>
  );
}
