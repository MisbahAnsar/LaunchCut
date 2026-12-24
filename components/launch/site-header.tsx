"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowUpRight, Github, Menu, X } from "lucide-react";

const LINKS = [
  { label: "Showcase", href: "/#showcase" },
  { label: "How it works", href: "/#how" },
  { label: "Studio", href: "/#studio" },
  { label: "Stack", href: "/#stack" },
  { label: "FAQ", href: "/#faq" },
];

export function LaunchCutMark({
  className = "h-8 w-8",
}: {
  className?: string;
}) {
  return (
    <span
      className={`relative flex items-center justify-center rounded-[10px] bg-ink text-white ${className}`}
    >
      <svg
        viewBox="0 0 24 24"
        className="h-[58%] w-[58%]"
        fill="none"
        aria-hidden
      >
        <path
          d="M5 5.5h9.5a4.5 4.5 0 0 1 0 9H9"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <path
          d="M5 5.5v13"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <path
          d="m15 15.5 3.5 3.5"
          stroke="currentColor"
          strokeOpacity="0.5"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
      </svg>
    </span>
  );
}

const SHRINK_AT = 40;

export function SiteHeader({ compact = false }: { compact?: boolean }) {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      setScrolled(window.scrollY > SHRINK_AT);
    };
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const state = scrolled || open ? "true" : "false";

  return (
    <header className="pointer-events-none sticky top-0 z-50 h-[var(--header-h)]">
      <div
        aria-hidden
        data-scrolled={state}
        className="nav-edge absolute inset-x-0 top-0 h-24"
      />
      <div className="relative px-3 pt-3 sm:px-4">
        <div
          data-scrolled={scrolled ? "true" : "false"}
          className="nav-shell pointer-events-auto mx-auto"
        >
          <div
            data-scrolled={state}
            className="nav-glass flex h-14 items-center gap-2 rounded-full pl-3 pr-2 sm:pl-5"
          >
            <span aria-hidden className="nav-glass-layer nav-glass-blur" />
            <span aria-hidden className="nav-glass-layer nav-glass-tint" />
            <span aria-hidden className="nav-glass-layer nav-glass-rim" />
            <Link
              href="/"
              className="flex shrink-0 items-center gap-2.5 rounded-lg text-[17px] font-semibold tracking-[-0.03em] text-ink"
            >
              <LaunchCutMark />
              LaunchCut
            </Link>

            <div className="ml-auto flex min-w-0 items-center gap-1">
              {!compact ? (
                <nav
                  aria-label="Primary"
                  className="hidden items-center gap-0.5 lg:flex"
                >
                  {LINKS.map((link) => (
                    <Link
                      key={link.href}
                      href={link.href}
                      className="whitespace-nowrap rounded-full px-3 py-1.5 text-[14px] font-medium text-ink-soft transition-colors hover:bg-black/[0.04] hover:text-ink"
                    >
                      {link.label}
                    </Link>
                  ))}
                </nav>
              ) : null}
              <a
                href="https://github.com/MisbahAnsar/LaunchCut"
                target="_blank"
                rel="noreferrer"
                aria-label="LaunchCut source on GitHub"
                className="ml-1 hidden h-9 w-9 items-center justify-center rounded-full text-ink-soft transition-colors hover:bg-black/[0.04] hover:text-ink sm:flex"
              >
                <Github className="h-[18px] w-[18px]" />
              </a>
              <Link
                href={compact ? "/" : "/#studio"}
                className="btn-primary ml-1 h-10 gap-1.5 px-4 text-[14px]"
              >
                {compact ? "Back to LaunchCut" : "Open the studio"}
                <ArrowUpRight className="hidden h-4 w-4 sm:block" />
              </Link>
              {!compact ? (
                <button
                  type="button"
                  aria-label={open ? "Close menu" : "Open menu"}
                  aria-expanded={open}
                  aria-controls="mobile-nav"
                  onClick={() => setOpen((value) => !value)}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-ink transition-colors hover:bg-black/[0.04] lg:hidden"
                >
                  {open ? (
                    <X className="h-5 w-5" />
                  ) : (
                    <Menu className="h-5 w-5" />
                  )}
                </button>
              ) : null}
            </div>
          </div>

          {open && !compact ? (
            <nav
              id="mobile-nav"
              aria-label="Mobile"
              data-solid="true"
              className="nav-glass mt-2 rounded-[24px] p-2 lg:hidden"
            >
              <span aria-hidden className="nav-glass-layer nav-glass-blur" />
              <span aria-hidden className="nav-glass-layer nav-glass-tint" />
              <span aria-hidden className="nav-glass-layer nav-glass-rim" />
              {LINKS.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setOpen(false)}
                  className="block rounded-[16px] px-4 py-3 text-[16px] font-medium text-ink-soft hover:bg-surface hover:text-ink"
                >
                  {link.label}
                </Link>
              ))}
            </nav>
          ) : null}
        </div>
      </div>
    </header>
  );
}
