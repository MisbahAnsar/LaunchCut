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
          stroke="#8f9cff"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
      </svg>
    </span>
  );
}

export function SiteHeader({ compact = false }: { compact?: boolean }) {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={`sticky top-0 z-50 h-[var(--header-h)] transition-[background-color,box-shadow,backdrop-filter] duration-300 ${
        scrolled || open
          ? "bg-[#f9f7f1]/85 shadow-[0_1px_0_rgba(42,41,35,0.07)] backdrop-blur-xl"
          : "bg-transparent"
      }`}
    >
      <div className="mx-auto flex h-full max-w-[1400px] items-center justify-between gap-4 px-4 sm:px-6">
        <Link
          href="/"
          className="flex items-center gap-2.5 rounded-lg text-[19px] font-semibold tracking-[-0.02em] text-ink"
        >
          <LaunchCutMark />
          LaunchCut
        </Link>

        {!compact ? (
          <nav
            aria-label="Primary"
            className="hidden items-center gap-1 lg:flex"
          >
            {LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="rounded-full px-3.5 py-2 text-[15px] text-ink/80 transition-colors hover:bg-black/[0.04] hover:text-ink"
              >
                {link.label}
              </Link>
            ))}
          </nav>
        ) : null}

        <div className="flex items-center gap-2">
          <a
            href="https://github.com/MisbahAnsar/LaunchCut"
            target="_blank"
            rel="noreferrer"
            aria-label="LaunchCut source on GitHub"
            className="hidden h-10 w-10 items-center justify-center rounded-full border border-black/[0.07] bg-white text-ink/80 transition-colors hover:text-ink sm:flex"
          >
            <Github className="h-[18px] w-[18px]" />
          </a>
          <Link
            href={compact ? "/" : "/#studio"}
            className="inline-flex h-10 items-center gap-1.5 rounded-full bg-ink px-4 text-[14px] font-medium text-white transition-[transform,background-color] hover:-translate-y-px hover:bg-black active:translate-y-0 sm:h-11 sm:px-5 sm:text-[15px]"
          >
            {compact ? "Back to LaunchCut" : "Open the studio"}
            <ArrowUpRight className="hidden h-4 w-4 sm:block" />
          </Link>
          {!compact ? (
            <button
              type="button"
              aria-label={open ? "Close menu" : "Open menu"}
              aria-expanded={open}
              onClick={() => setOpen((value) => !value)}
              className="flex h-10 w-10 items-center justify-center rounded-full text-ink lg:hidden"
            >
              {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          ) : null}
        </div>
      </div>
      {open && !compact ? (
        <nav
          aria-label="Mobile"
          className="border-t border-black/[0.06] bg-[#f9f7f1]/95 px-4 pb-4 pt-2 backdrop-blur-xl lg:hidden"
        >
          {LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={() => setOpen(false)}
              className="block rounded-xl px-3 py-3 text-[16px] text-ink/85 hover:bg-black/[0.04]"
            >
              {link.label}
            </Link>
          ))}
        </nav>
      ) : null}
    </header>
  );
}
