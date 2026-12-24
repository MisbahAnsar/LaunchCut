"use client";

import { useEffect, useState } from "react";
import { ArrowUp, Check, CircleDollarSign, Film, Link2, Play, Sparkles } from "lucide-react";

const STEPS = [
  {
    title: "paste a link",
    copy: "a product site or a github repo. no account, no timeline, no sign-up wall.",
  },
  {
    title: "firecrawl reads the page",
    copy: "title, description, markdown and brand colors land in convex in real time.",
  },
  {
    title: "hedra writes + prices it",
    copy: "a three-scene storyboard, an upfront estimate, and one job per scene.",
  },
  {
    title: "watch the reel land",
    copy: "keyframes chain into clips, voiceovers join them, the reel plays in the browser.",
  },
];

function StepVisual({ step }: { step: number }) {
  if (step === 0) {
    return (
      <div className="rounded-[18px] border border-black/5 bg-white p-3 shadow-[0_20px_40px_-28px_rgba(35,30,20,0.5)]">
        <div className="flex items-center gap-2 rounded-[12px] border border-black/5 px-3 py-3">
          <Link2 className="h-4 w-4 shrink-0 text-muted-foreground" />
          <span className="truncate text-[13px] text-foreground/80">https://www.convex.dev</span>
        </div>
        <div className="mt-3 flex items-center justify-between gap-2">
          <div className="flex gap-1.5">
            <span className="rounded-full border border-black/10 px-2.5 py-1 text-[11px] text-muted-foreground">try convex.dev</span>
            <span className="rounded-full border border-black/10 px-2.5 py-1 text-[11px] text-muted-foreground">try heykiki.lol</span>
          </div>
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-ink text-white">
            <ArrowUp className="h-4 w-4" />
          </span>
        </div>
      </div>
    );
  }

  if (step === 1) {
    return (
      <div className="rounded-[18px] border border-black/5 bg-white p-4 shadow-[0_20px_40px_-28px_rgba(35,30,20,0.5)]">
        <div className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-black/15" />
          <span className="h-2 w-2 rounded-full bg-black/15" />
          <span className="h-2 w-2 rounded-full bg-black/15" />
          <span className="ml-2 flex-1 truncate rounded-full bg-black/[0.04] px-2.5 py-1 text-[10px] text-muted-foreground">
            convex.dev · firecrawl scrape
          </span>
        </div>
        <p className="mt-4 text-[11px] uppercase tracking-[0.18em] text-muted-foreground">title</p>
        <p className="text-[15px] font-medium">Convex</p>
        <p className="mt-3 text-[11px] uppercase tracking-[0.18em] text-muted-foreground">description</p>
        <p className="text-[13px] leading-5 text-foreground/75">
          The backend that keeps every open tab in sync.
        </p>
        <div className="mt-3 flex items-center gap-2">
          {["#102033", "#E7F3FF", "#F7F1E6"].map((color) => (
            <span
              key={color}
              className="h-6 w-6 rounded-full border border-black/10"
              style={{ backgroundColor: color }}
              title={color}
            />
          ))}
          <span className="text-[11px] text-muted-foreground">brand colors</span>
        </div>
        <div className="mt-3 rounded-[10px] bg-black/[0.035] p-2.5 font-mono text-[10px] leading-4 text-muted-foreground">
          # Convex · realtime backend
          <br />
          Live queries, mutations, scheduled jobs…
        </div>
      </div>
    );
  }

  if (step === 2) {
    return (
      <div className="rounded-[18px] border border-black/5 bg-white p-4 shadow-[0_20px_40px_-28px_rgba(35,30,20,0.5)]">
        <div className="flex items-center gap-2 text-[12px] font-medium">
          <CircleDollarSign className="h-4 w-4 text-[#6378fd]" />
          hedra estimate
        </div>
        <div className="mt-3 space-y-2">
          {[
            ["3 keyframes", "gpt-image-2", "$0.158"],
            ["3 clips", "kling-25-turbo", "$2.100"],
            ["3 voiceovers", "elevenlabs", "$0.036"],
          ].map(([name, model, price]) => (
            <div
              key={name}
              className="flex items-center justify-between rounded-[10px] border border-black/[0.06] px-3 py-2 text-[12px]"
            >
              <span className="text-muted-foreground">
                <span className="mr-2 font-medium text-foreground">{name}</span>
                {model}
              </span>
              <span className="font-mono text-[11px]">{price}</span>
            </div>
          ))}
        </div>
        <div className="mt-3 flex items-center justify-between border-t border-dashed border-black/10 pt-3 text-[13px]">
          <span className="font-medium">three-scene reel</span>
          <span className="font-mono">$2.294</span>
        </div>
        <p className="mt-2 flex items-center gap-1.5 text-[11px] text-muted-foreground">
          <Check className="h-3.5 w-3.5 text-emerald-600" /> priced before anything runs
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-[18px] border border-black/5 bg-[#0e0d0c] p-2 shadow-[0_24px_48px_-28px_rgba(35,30,20,0.65)]">
      <div className="relative aspect-video overflow-hidden rounded-[12px] bg-[#ddd]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/demo/convex-1.png" alt="keyframe of a showcase reel" className="h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
        <span className="absolute left-3 top-3 flex items-center gap-1.5 rounded-full bg-black/55 px-2 py-1 text-[10px] text-white backdrop-blur">
          <Film className="h-3 w-3" /> scene 01 / 03
        </span>
        <span className="absolute bottom-3 left-3 right-3 text-[12px] leading-5 text-white">
          &ldquo;Your app and your data stay on the same page.&rdquo;
        </span>
      </div>
      <div className="flex items-center justify-between px-2 py-2.5">
        <div className="flex gap-1">
          {[0, 1, 2].map((i) => (
            <span key={i} className={`h-1.5 w-7 rounded-full ${i === 0 ? "bg-white" : "bg-white/25"}`} />
          ))}
        </div>
        <div className="flex items-center gap-1.5 text-[11px] text-white">
          <Play className="h-3.5 w-3.5 fill-white" /> plays in the browser
        </div>
      </div>
    </div>
  );
}

export function HowItWorks() {
  const [step, setStep] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setStep((value) => (value + 1) % STEPS.length);
    }, 5200);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <section id="how" className="mx-auto max-w-shell scroll-mt-24 px-4 py-16 sm:px-6 md:py-24">
      <div className="overflow-hidden rounded-[28px] bg-[#101010] p-5 text-white sm:p-8 md:p-12">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="flex items-center gap-2 text-[11px] uppercase tracking-[0.22em] text-white/45">
              <Sparkles className="h-3.5 w-3.5" /> how it works
            </p>
            <h2 className="mt-2 font-serif text-3xl lowercase tracking-tight sm:text-4xl">
              from one link to a launch reel
            </h2>
          </div>
          <p className="text-[13px] text-white/45">four steps · one paste</p>
        </div>

        <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,360px)_1fr] lg:gap-14">
          <ol className="relative space-y-1 pl-1">
            <span className="absolute bottom-5 left-[9px] top-5 w-px bg-white/15" />
            {STEPS.map((item, index) => {
              const active = index === step;
              return (
                <li key={item.title} className="relative">
                  <button
                    type="button"
                    onClick={() => setStep(index)}
                    className={`group flex w-full items-start gap-4 rounded-[18px] p-4 text-left transition-colors ${
                      active ? "bg-white/[0.08]" : "hover:bg-white/[0.04]"
                    }`}
                  >
                    <span className="relative mt-1.5 flex h-4 w-4 shrink-0 items-center justify-center">
                      <span
                        className={`absolute inset-0 rounded-full transition-colors ${
                          active ? "bg-[#aab4ff]" : "bg-white/25 group-hover:bg-white/40"
                        }`}
                      />
                      <span
                        className={`absolute inset-0 rounded-full transition-shadow ${
                          active ? "shadow-[0_0_0_5px_rgba(170,180,255,0.22)]" : ""
                        }`}
                      />
                    </span>
                    <span className="min-w-0">
                      <span
                        className={`block text-lg tracking-tight transition-colors ${
                          active ? "text-white" : "text-white/65"
                        }`}
                      >
                        {item.title}
                      </span>
                      <span
                        className={`mt-1 block text-[13.5px] leading-6 transition-colors ${
                          active ? "text-white/70" : "text-white/40"
                        }`}
                      >
                        {item.copy}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>

          <div className="glow-card-blue relative flex items-center justify-center overflow-hidden rounded-[24px] p-5 sm:p-10">
            <div className="w-full max-w-[460px] rotate-[-1.2deg] transition-transform duration-500">
              <StepVisual step={step} />
            </div>
            <span className="absolute left-4 top-4 flex items-center gap-1.5 rounded-full bg-white/70 px-2.5 py-1 text-[10px] uppercase tracking-[0.16em] text-foreground/60 backdrop-blur">
              step 0{step + 1}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
