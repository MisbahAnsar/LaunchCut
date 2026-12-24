import Link from "next/link";
import { Clapperboard, Github } from "lucide-react";

const LINKS = [
  { label: "studio", href: "/#studio" },
  { label: "how it works", href: "/#how" },
  { label: "the stack", href: "/#stack" },
  { label: "faq", href: "/#faq" },
];

export function SiteHeader({ compact = false }: { compact?: boolean }) {
  return (
    <header className="sticky top-0 z-40 px-3 pt-3 sm:px-5 sm:pt-4">
      <div className="mx-auto flex h-14 max-w-shell items-center justify-between gap-3 rounded-full border border-white/80 bg-white/70 px-3 pl-4 shadow-[0_12px_32px_-24px_rgba(35,30,20,0.55)] backdrop-blur-xl sm:px-4">
        <Link href="/" className="flex items-center gap-2.5 text-[15px] font-medium tracking-tight">
          <span className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-ink text-white">
            <Clapperboard className="h-4 w-4" strokeWidth={2.2} />
          </span>
          <span>launchcut</span>
        </Link>

        {!compact ? (
          <nav className="hidden items-center gap-1 text-[13px] text-muted-foreground md:flex">
            {LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="rounded-full px-3 py-1.5 transition-colors hover:bg-black/[0.05] hover:text-foreground"
              >
                {link.label}
              </Link>
            ))}
          </nav>
        ) : (
          <p className="hidden text-[13px] text-muted-foreground md:block">reactive storyboard studio</p>
        )}

        <div className="flex items-center gap-1.5">
          <a
            href="https://github.com/MisbahAnsar/LaunchCut"
            target="_blank"
            rel="noreferrer"
            aria-label="LaunchCut on GitHub"
            className="flex h-9 w-9 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-black/[0.05] hover:text-foreground"
          >
            <Github className="h-[18px] w-[18px]" />
          </a>
          <Link
            href="/#studio"
            className="inline-flex h-10 items-center rounded-full bg-ink px-4 text-[13px] font-medium text-white transition-transform hover:-translate-y-0.5"
          >
            open the studio
          </Link>
        </div>
      </div>
    </header>
  );
}
