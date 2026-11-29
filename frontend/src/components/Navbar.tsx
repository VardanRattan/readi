"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useWorkspace } from "@/context/WorkspaceContext";
import { Badge } from "@/components/ui/Badge";
import { ArrowUpRight, Check, ChevronDown, Menu, Plus, X } from "lucide-react";
import { ReadiMark } from "@/components/ReadiMark";
import { api } from "@/lib/api";

const navLinks = [
  { href: "/", label: "Workspace" },
  { href: "/profile", label: "Profile" },
  { href: "/analyze", label: "Analyze JD" },
  { href: "/compare", label: "Compare" },
];

export function Navbar() {
  const pathname = usePathname();
  const {
    profiles,
    activeProfileId,
    activeProfile,
    setActiveProfileId,
    isLoadingProfiles,
    showToast,
  } = useWorkspace();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setDropdownOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const presets = profiles.filter((profile) => profile.is_preset);
  const customs = profiles.filter((profile) => !profile.is_preset);

  async function handleSignOut() {
    try {
      await api.logout();
      window.location.replace("/login");
    } catch (error: unknown) {
      showToast(
        error instanceof Error ? error.message : "Could not sign out.",
        "error",
      );
    }
  }

  return (
    <header className="site-header">
      <div className="site-header-inner">
        <Link href="/" className="brand-mark" aria-label="Readi workspace">
          <span className="brand-icon" aria-hidden="true">
            <ReadiMark size={34} />
          </span>
          <span className="brand-name">Readi</span>
        </Link>

        <nav className="desktop-nav" aria-label="Main navigation">
          {navLinks.map((link) => {
            const isActive =
              link.href === "/"
                ? pathname === "/"
                : pathname === link.href ||
                  pathname.startsWith(`${link.href}/`);

            return (
              <Link
                key={link.href}
                href={link.href}
                className={`nav-link${isActive ? " is-active" : ""}`}
                aria-current={isActive ? "page" : undefined}
                onClick={() => {
                  setMobileMenuOpen(false);
                  setDropdownOpen(false);
                }}
              >
                <span>{link.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="header-actions">
          <div className="persona-control" ref={dropdownRef}>
            <button
              type="button"
              onClick={() => setDropdownOpen((open) => !open)}
              className="persona-trigger"
              aria-label="Choose active candidate profile"
              aria-expanded={dropdownOpen}
              aria-haspopup="menu"
            >
              <span className="persona-avatar" aria-hidden="true">
                {activeProfile?.full_name?.slice(0, 1) ?? "R"}
              </span>
              <span className="persona-trigger-copy">
                <span className="persona-trigger-name">
                  {isLoadingProfiles
                    ? "Loading candidate"
                    : activeProfile?.full_name || "Choose candidate"}
                </span>
              </span>
              <ChevronDown
                size={15}
                className={dropdownOpen ? "chevron-open" : ""}
              />
            </button>

            {dropdownOpen && (
              <div className="persona-menu" role="menu">
                <div className="persona-menu-heading">
                  <span>Switch candidate</span>
                </div>
                {presets.length > 0 && (
                  <>
                    <p className="persona-menu-label">DEMO PROFILES</p>
                    {presets.map((profile) => {
                      const selected = profile.id === activeProfileId;
                      return (
                        <button
                          key={profile.id}
                          type="button"
                          role="menuitemradio"
                          aria-checked={selected}
                          className={`persona-menu-item${selected ? " selected" : ""}`}
                          onClick={() => {
                            setActiveProfileId(profile.id);
                            setDropdownOpen(false);
                          }}
                        >
                          <span className="persona-avatar small">
                            {profile.full_name.slice(0, 1)}
                          </span>
                          <span className="persona-menu-copy">
                            <strong>{profile.full_name}</strong>
                            <small>
                              {profile.headline || "Early-career profile"}
                            </small>
                          </span>
                          {selected && <Check size={16} />}
                        </button>
                      );
                    })}
                  </>
                )}
                {customs.length > 0 && (
                  <>
                    <p className="persona-menu-label divider">YOUR PROFILES</p>
                    {customs.map((profile) => {
                      const selected = profile.id === activeProfileId;
                      return (
                        <button
                          key={profile.id}
                          type="button"
                          role="menuitemradio"
                          aria-checked={selected}
                          className={`persona-menu-item${selected ? " selected" : ""}`}
                          onClick={() => {
                            setActiveProfileId(profile.id);
                            setDropdownOpen(false);
                          }}
                        >
                          <span className="persona-avatar small">
                            {profile.full_name.slice(0, 1)}
                          </span>
                          <span className="persona-menu-copy">
                            <strong>{profile.full_name}</strong>
                            <small>
                              {profile.headline || "Custom profile"}
                            </small>
                          </span>
                          {selected && <Check size={16} />}
                        </button>
                      );
                    })}
                  </>
                )}
                <Link
                  href="/profile"
                  className="persona-create"
                  onClick={() => setDropdownOpen(false)}
                >
                  <Plus size={15} />
                  Create or edit profile
                  <ArrowUpRight size={14} className="ml-auto" />
                </Link>
              </div>
            )}
          </div>

          <Link href="/analyze" className="header-cta">
            New analysis <ArrowUpRight size={14} />
          </Link>

          <button
            type="button"
            className="header-signout"
            onClick={handleSignOut}
          >
            Sign out
          </button>

          <button
            type="button"
            className="mobile-menu-toggle"
            onClick={() => setMobileMenuOpen((open) => !open)}
            aria-label={mobileMenuOpen ? "Close navigation" : "Open navigation"}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <nav className="mobile-nav" aria-label="Mobile navigation">
          <div className="mobile-nav-profile">
            <span className="persona-avatar">
              {activeProfile?.full_name?.slice(0, 1) ?? "R"}
            </span>
            <span>
              <strong>{activeProfile?.full_name || "Choose profile"}</strong>
            </span>
            {activeProfile?.is_preset && <Badge variant="strong">DEMO</Badge>}
          </div>
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={`mobile-nav-link${pathname === link.href ? " is-active" : ""}`}
              onClick={() => setMobileMenuOpen(false)}
            >
              {link.label}
              <ArrowUpRight size={15} />
            </Link>
          ))}
          <button
            type="button"
            className="header-signout mobile-signout"
            onClick={handleSignOut}
          >
            Sign out
          </button>
        </nav>
      )}
    </header>
  );
}
