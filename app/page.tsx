"use client";

import { useAction, useMutation, useQuery } from "convex/react";
import Link from "next/link";
import { FormEvent, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  Check,
  Clapperboard,
  Film,
  Link2,
  Loader2,
  Play,
  Sparkles,
  Wand2,
} from "lucide-react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { HowItWorks } from "@/components/launch/how-it-works";
import { SiteHeader } from "@/components/launch/site-header";
import { Studio } from "@/components/launch/studio";

const PRESETS = [
  { label: "convex.dev", url: "https://www.convex.dev" },
  { label: "heykiki.lol", url: "https://www.heykiki.lol" },
];

const SHOWCASE_FRAMES = [
  { url: "https://www.convex.dev", label: "convex", scene: "hook", src: "/demo/convex-1.png" },
  { url: "https://www.heykiki.lol", label: "heykiki", scene: "hook", src: "/demo/kiki-1.png" },
  { url: "https://www.convex.dev", label: "convex", scene: "product in action", src: "/demo/convex-2.png" },
  { url: "https://www.heykiki.lol", label: "heykiki", scene: "product in action", src: "/demo/kiki-2.png" },
  { url: "https://www.convex.dev", label: "convex", scene: "cta", src: "/demo/convex-3.png" },
  { url: "https://www.heykiki.lol", label: "heykiki", scene: "cta", src: "/demo/kiki-3.png" },
];

const PARTNERS = [
  {
    name: "Convex",
    role: "database, queries, mutations, actions, webhooks, scheduler",
    tag: "realtime backend",
    tone: "glow-card-blue",
  },
  {
    name: "Firecrawl",
    role: "reads the page for markdown, title, description and brand colors",
    tag: "page scrape",
    tone: "glow-card-peach",
  },
  {
    name: "Hedra",
    role: "storyboard chat, cost estimates, image, video and speech jobs",
    tag: "generation",
    tone: "glow-card-mint",
  },
];

const MODELS = [
  { name: "glm-5.3", job: "storyboard" },
  { name: "gpt-image-2", job: "keyframes" },
  { name: "kling-25-turbo", job: "motion" },
  { name: "elevenlabs multilingual v2", job: "voiceover" },
];

const FAQS = [
  {
    q: "do I need an account?",
    a: "no. paste a link and the studio opens. there is no login, no credit card, and nothing to install.",
  },
  {
    q: "what does a reel cost?",
    a: "the three-scene showcase reel is catalog math: roughly $0.158 for keyframes, $2.10 for clips and $0.036 for voice, about $2.29 total. every live project shows its own hedra estimate before you run it.",
  },
  {
    q: "what if the API keys aren't configured?",
    a: "the showcase reels still play, because they are seeded and make zero API calls. pasting a live URL will tell you plainly which key is missing instead of failing silently.",
  },
  {
    q: "how is the reel actually made?",
    a: "firecrawl reads the page, hedra writes a three-scene storyboard, gpt-image-2 paints each keyframe, kling turns the keyframe into motion, and elevenlabs adds the voiceover. convex keeps every job and event in sync as they finish.",
  },
  {
    q: "can I see what ran?",
    a: "yes. the stack inspector in the studio shows the hedra job and asset ids, the firecrawl markdown and the live event log for every project.",
  },
  {
    q: "is it open source?",
    a: "yes. the code lives on github, built for convex build break week 2 with convex, firecrawl and hedra.",
  },
];

function friendlyError(err: unknown, fallback: string) {
  const raw = err instanceof Error ? err.message : fallback;
  const match = raw.match(/Uncaught Error: ([^\n]+)/);
  return match?.[1] ?? raw;
}

export default function HomePage() {
  const demos = useQuery(api.projects.listDemos);
  const seed = useMutation(api.seed.seedDemoProjects);
  const create = useMutation(api.projects.create);
  const prepare = useAction(api.pipeline.prepareProject);
  const [url, setUrl] = useState("");
  const [activeId, setActiveId] = useState<Id<"projects"> | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const studioRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (demos && demos.length === 0) {
      void seed({});
    }
  }, [demos, seed]);

  async function start(nextUrl: string) {
    setBusy(true);
    setError(null);
    try {
      const projectId = await create({ url: nextUrl });
      setActiveId(projectId);
      await prepare({ projectId });
    } catch (err) {
      setError(friendlyError(err, "Could not start that URL."));
    } finally {
      setBusy(false);
    }
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (url.trim()) {
      void start(url);
    }
  }

  function openDemo(demoUrl: string, fallbackUrl: string) {
    const match = demos?.find((demo) => demo.url === demoUrl);
    if (match) {
      setActiveId(match._id);
      studioRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    } else {
      void start(fallbackUrl);
    }
  }

  function choosePreset(preset: { url: string }) {
    if (busy) {
      return;
    }
    const match = demos?.find((demo) => demo.url === preset.url);
    if (match) {
      setActiveId(match._id);
      studioRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    } else {
      void start(preset.url);
    }
  }

  const effectiveId = activeId ?? demos?.[0]?._id ?? null;
  const activeDemo = demos?.find((demo) => demo._id === effectiveId);

  return (
    <div id="top" className="overflow-x-clip">
      <SiteHeader />

      <main>
        {/* hero */}
        <section className="relative">
          <div className="glow-hero pointer-events-none absolute inset-x-0 top-0 h-[820px]" />
          <div className="relative mx-auto max-w-shell px-4 pt-16 text-center sm:px-6 md:pt-24">
            <p className="animate-rise inline-flex items-center gap-2 rounded-full border border-white/80 bg-white/70 px-3.5 py-1.5 text-[11px] uppercase tracking-[0.18em] text-muted-foreground shadow-[0_8px_24px_-18px_rgba(35,30,20,0.5)] backdrop-blur">
              <span className="h-1.5 w-1.5 rounded-full bg-[#6378fd]" />
              convex · firecrawl · hedra — no login
            </p>

            <h1 className="animate-rise mx-auto mt-7 max-w-4xl text-balance font-serif text-[44px] leading-[1.02] tracking-[-0.03em] md:text-[72px] lg:text-[84px]">
              paste a link.
              <br />
              <span className="italic text-foreground/60">get a launch video.</span>
            </h1>

            <p className="animate-rise mx-auto mt-6 max-w-xl text-balance text-base leading-7 text-muted-foreground md:text-lg">
              launchcut reads your product page, writes a three-scene storyboard, prices
              it before anything runs, and plays the finished reel with voiceover.
            </p>

            <form onSubmit={onSubmit} className="animate-rise mx-auto mt-10 max-w-2xl text-left">
              <div className="shadow-lift rounded-[28px] border border-black/[0.06] bg-white/85 p-2.5 backdrop-blur">
                <div className="flex items-start gap-2.5 rounded-[20px] bg-white px-4 py-2 ring-1 ring-black/[0.04] focus-within:ring-[#6378fd]/50">
                  <Link2 className="mt-3.5 h-[18px] w-[18px] shrink-0 text-muted-foreground" />
                  <input
                    value={url}
                    onChange={(event) => setUrl(event.target.value)}
                    placeholder="https://your-product.com or a github repo"
                    aria-label="Product URL or GitHub repo"
                    className="min-h-[56px] w-full bg-transparent py-3 text-[15px] outline-none placeholder:text-muted-foreground/70 sm:text-base"
                  />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 px-1 pt-2.5 sm:px-1.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="hidden pl-1 text-[12px] text-muted-foreground sm:inline">or play a showcase</span>
                    {PRESETS.map((preset) => (
                      <button
                        key={preset.url}
                        type="button"
                        onClick={() => choosePreset(preset)}
                        className="inline-flex items-center gap-1.5 rounded-full border border-black/[0.08] bg-white px-3 py-1.5 text-[12px] text-foreground/75 transition-colors hover:border-black/20 hover:text-foreground"
                      >
                        <Play className="h-3 w-3 fill-current" />
                        {preset.label}
                      </button>
                    ))}
                  </div>
                  <button
                    type="submit"
                    disabled={busy}
                    className="inline-flex h-11 items-center gap-2 rounded-full bg-ink px-5 text-[14px] font-medium text-white transition-transform hover:-translate-y-0.5 disabled:translate-y-0 disabled:opacity-60"
                  >
                    {busy ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" /> reading…
                      </>
                    ) : (
                      <>
                        make a cut <ArrowUp className="h-4 w-4" />
                      </>
                    )}
                  </button>
                </div>
              </div>
              {error ? (
                <div
                  role="alert"
                  className="mt-3 flex items-start gap-2.5 rounded-2xl border border-[#e8c9c2] bg-[#fdf3f0] px-4 py-3 text-[13px] leading-6 text-[#8a3a2c]"
                >
                  <AlertCircle className="mt-1 h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              ) : null}
            </form>

            <div className="mt-5 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[12px] text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <Check className="h-3.5 w-3.5 text-emerald-600" /> 3 scenes, priced upfront
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Check className="h-3.5 w-3.5 text-emerald-600" /> voiceover included
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Check className="h-3.5 w-3.5 text-emerald-600" /> showcase reels play with no keys
              </span>
            </div>
          </div>

          {/* showcase filmstrip */}
          <div className="animate-marquee-wrap mask-fade-x relative mt-14 overflow-hidden pb-2 md:mt-20">
            <div className="animate-marquee flex w-max gap-3 px-3 sm:gap-4 sm:px-6">
              {[...SHOWCASE_FRAMES, ...SHOWCASE_FRAMES].map((frame, index) => (
                <button
                  key={`${frame.src}-${index}`}
                  type="button"
                  onClick={() => openDemo(frame.url, frame.url)}
                  className="group relative aspect-video w-[260px] overflow-hidden rounded-[18px] border border-black/[0.06] bg-white text-left shadow-[0_20px_40px_-30px_rgba(35,30,20,0.6)] sm:w-[340px]"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={frame.src}
                    alt=""
                    className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.04]"
                  />
                  <span className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/0 to-black/0" />
                  <span className="absolute left-3.5 top-3.5 flex h-8 w-8 items-center justify-center rounded-full bg-white/85 text-ink opacity-0 backdrop-blur transition-opacity group-hover:opacity-100">
                    <Play className="ml-0.5 h-3.5 w-3.5 fill-current" />
                  </span>
                  <span className="absolute inset-x-3.5 bottom-3.5 flex items-end justify-between gap-2 text-white">
                    <span>
                      <span className="block text-[13px] font-medium leading-tight">{frame.label}</span>
                      <span className="block text-[11px] text-white/70">scene · {frame.scene}</span>
                    </span>
                    <span className="rounded-full bg-white/15 px-2 py-0.5 text-[10px] uppercase tracking-[0.14em] backdrop-blur">
                      seeded
                    </span>
                  </span>
                </button>
              ))}
            </div>
          </div>
          <p className="mt-4 text-center text-[12px] text-muted-foreground">
            two showcase reels, seeded so they play with zero api spend — click any frame
          </p>
        </section>

        <HowItWorks />

        {/* studio */}
        <section id="studio" className="relative scroll-mt-24">
          <div className="mx-auto max-w-shell px-4 pt-4 sm:px-6 md:pt-8">
            <div className="mx-auto max-w-2xl text-center">
              <p className="flex items-center justify-center gap-2 text-[11px] uppercase tracking-[0.22em] text-muted-foreground">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse-dot" />
                the studio, live
              </p>
              <h2 className="mt-3 text-balance font-serif text-3xl lowercase tracking-tight sm:text-5xl">
                not a mockup. it&apos;s running.
              </h2>
              <p className="mx-auto mt-4 max-w-xl text-balance text-[15px] leading-7 text-muted-foreground">
                every scene, cost and event below comes straight from convex. open a showcase
                reel, scrub the prompts, inspect the stack.
              </p>
            </div>

            <div ref={studioRef} className="scroll-mt-24">
              <div className="mx-auto mt-10 max-w-5xl">
                <div className="flex flex-wrap items-center justify-between gap-3 px-1 pb-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {demos?.map((demo) => (
                      <button
                        key={demo._id}
                        type="button"
                        onClick={() => setActiveId(demo._id)}
                        className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-[12px] transition-colors ${
                          demo._id === effectiveId
                            ? "border-ink bg-ink text-white"
                            : "border-black/10 bg-white/70 text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        <Clapperboard className="h-3.5 w-3.5" />
                        {demo.title.toLowerCase()}
                      </button>
                    ))}
                    {effectiveId ? null : (
                      <span className="text-[12px] text-muted-foreground">seeding showcases…</span>
                    )}
                  </div>
                  {effectiveId ? (
                    <Link
                      href={`/project/${effectiveId}`}
                      className="inline-flex items-center gap-1.5 text-[13px] font-medium text-foreground underline-offset-4 hover:underline"
                    >
                      open the full studio <ArrowUpRight className="h-3.5 w-3.5" />
                    </Link>
                  ) : null}
                </div>

                <div className="shadow-lift overflow-hidden rounded-[26px] border border-black/[0.07] bg-white/80 backdrop-blur">
                  <div className="flex items-center gap-3 border-b border-black/[0.06] bg-white/70 px-4 py-3">
                    <div className="flex gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-full bg-[#f2b8ad]" />
                      <span className="h-2.5 w-2.5 rounded-full bg-[#f3d999]" />
                      <span className="h-2.5 w-2.5 rounded-full bg-[#b6dfb4]" />
                    </div>
                    <div className="flex min-w-0 flex-1 items-center gap-2 rounded-full bg-black/[0.04] px-3 py-1.5 text-[11px] text-muted-foreground">
                      <span className="truncate">
                        launchcut.studio/{activeDemo ? activeDemo.title.toLowerCase() : "loading"}
                      </span>
                    </div>
                    <span className="hidden items-center gap-1.5 text-[11px] text-muted-foreground sm:inline-flex">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> live via convex
                    </span>
                  </div>
                  <div className="bg-[#fbf9f5] p-4 sm:p-6 md:p-8">
                    {effectiveId ? (
                      <Studio projectId={effectiveId} />
                    ) : (
                      <div className="flex items-center justify-center gap-2 py-24 text-sm text-muted-foreground">
                        <Loader2 className="h-4 w-4 animate-spin" /> seeding the showcase reels…
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* inside the studio */}
        <section className="mx-auto max-w-shell px-4 py-16 sm:px-6 md:py-24">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-[11px] uppercase tracking-[0.22em] text-muted-foreground">
              what you get
            </p>
            <h2 className="mt-3 text-balance font-serif text-3xl lowercase tracking-tight sm:text-5xl">
              a studio that shows its work
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-balance text-[15px] leading-7 text-muted-foreground">
              no black box. every step is a visible job with a price, a prompt you can edit and
              a status you can watch.
            </p>
          </div>

          <div className="mt-12 grid gap-4 md:grid-cols-2">
            <article className="glow-card-blue flex min-h-[380px] flex-col justify-between overflow-hidden rounded-[26px] border border-white/70 p-6 sm:p-8">
              <div className="mx-auto w-full max-w-sm rounded-[18px] border border-black/[0.06] bg-white p-4 shadow-[0_24px_48px_-32px_rgba(35,30,20,0.5)]">
                <div className="flex items-center gap-2 rounded-[10px] border border-black/[0.06] px-3 py-2 text-[12px] text-muted-foreground">
                  <Link2 className="h-3.5 w-3.5" /> convex.dev
                </div>
                <div className="mt-3 flex items-center gap-2">
                  <span className="rounded-full bg-black/[0.05] px-2.5 py-1 text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
                    firecrawl
                  </span>
                  <span className="text-[12px] font-medium">Convex</span>
                </div>
                <div className="mt-3 space-y-1.5">
                  <span className="block h-2 w-full rounded-full bg-black/[0.07]" />
                  <span className="block h-2 w-4/5 rounded-full bg-black/[0.07]" />
                  <span className="block h-2 w-2/3 rounded-full bg-black/[0.05]" />
                </div>
                <div className="mt-4 flex items-center gap-1.5">
                  {["#102033", "#E7F3FF", "#F7F1E6"].map((color) => (
                    <span
                      key={color}
                      className="h-5 w-5 rounded-full border border-black/10"
                      style={{ backgroundColor: color }}
                    />
                  ))}
                  <span className="ml-1 text-[10px] text-muted-foreground">brand colors</span>
                </div>
              </div>
              <div className="mt-8">
                <h3 className="text-lg font-medium tracking-tight sm:text-xl">reads the page, not just the title</h3>
                <p className="mt-1.5 max-w-md text-[14px] leading-6 text-foreground/65">
                  firecrawl pulls markdown, description and brand colors, so the storyboard and
                  keyframes match the product you actually shipped.
                </p>
              </div>
            </article>

            <article className="glow-card-mint flex min-h-[380px] flex-col justify-between overflow-hidden rounded-[26px] border border-white/70 p-6 sm:p-8">
              <div className="mx-auto w-full max-w-sm rounded-[18px] border border-black/[0.06] bg-white p-4 shadow-[0_24px_48px_-32px_rgba(35,30,20,0.5)]">
                <p className="flex items-center justify-between text-[12px] font-medium">
                  <span className="flex items-center gap-2">
                    <Clapperboard className="h-3.5 w-3.5 text-[#6378fd]" /> three scenes
                  </span>
                  <span className="font-mono text-[11px] text-muted-foreground">$2.294</span>
                </p>
                <div className="mt-3 space-y-2">
                  {[
                    ["image", "keyframe", "done"],
                    ["video", "motion", "done"],
                    ["voice", "voiceover", "done"],
                  ].map(([label, sub], index) => (
                    <div
                      key={label}
                      className="flex items-center justify-between rounded-[10px] border border-black/[0.06] px-3 py-2"
                    >
                      <span className="flex items-center gap-2 text-[12px]">
                        <span className="flex h-4 w-4 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                          <Check className="h-2.5 w-2.5" />
                        </span>
                        <span className="capitalize">{label}</span>
                        <span className="text-muted-foreground">{sub}</span>
                      </span>
                      <span className="text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
                        0{index + 1} ready
                      </span>
                    </div>
                  ))}
                </div>
                <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-black/[0.06]">
                  <div className="h-full w-full rounded-full bg-gradient-to-r from-[#6378fd] to-emerald-400" />
                </div>
              </div>
              <div className="mt-8">
                <h3 className="text-lg font-medium tracking-tight sm:text-xl">every scene moves in the open</h3>
                <p className="mt-1.5 max-w-md text-[14px] leading-6 text-foreground/65">
                  image, video and voice run as named hedra jobs. progress, cost and status
                  update live as each one lands.
                </p>
              </div>
            </article>

            <article className="glow-card-peach flex min-h-[380px] flex-col justify-between overflow-hidden rounded-[26px] border border-white/70 p-6 sm:p-8">
              <div className="mx-auto w-full max-w-sm rounded-[18px] border border-black/[0.06] bg-white p-4 shadow-[0_24px_48px_-32px_rgba(35,30,20,0.5)]">
                <p className="text-[10px] uppercase tracking-[0.16em] text-muted-foreground">voiceover · scene 01</p>
                <div className="mt-2 rounded-[12px] border border-black/[0.06] p-3 text-[13px] leading-5">
                  Your app and your data stay on the same page. No refresh.
                  <span className="ml-0.5 inline-block h-4 w-[2px] translate-y-0.5 bg-[#6378fd] animate-pulse-dot" />
                </div>
                <div className="mt-3 flex items-center justify-between">
                  <span className="flex items-center gap-2 text-[11px] text-muted-foreground">
                    <Wand2 className="h-3.5 w-3.5" /> edits save straight to convex
                  </span>
                  <span className="rounded-full bg-ink px-3 py-1.5 text-[11px] font-medium text-white">
                    regenerate scene
                  </span>
                </div>
              </div>
              <div className="mt-8">
                <h3 className="text-lg font-medium tracking-tight sm:text-xl">rewrite a line, rerun one scene</h3>
                <p className="mt-1.5 max-w-md text-[14px] leading-6 text-foreground/65">
                  visual prompt, motion and voiceover are yours to edit. tweak a scene and
                  regenerate just that one instead of starting over.
                </p>
              </div>
            </article>

            <article className="glow-card-sand flex min-h-[380px] flex-col justify-between overflow-hidden rounded-[26px] border border-white/70 p-6 sm:p-8">
              <div className="mx-auto w-full max-w-sm rounded-[18px] border border-black/[0.06] bg-white p-4 shadow-[0_24px_48px_-32px_rgba(35,30,20,0.5)]">
                <div className="flex items-center justify-between text-[12px]">
                  <span className="flex items-center gap-2 font-medium">
                    <Sparkles className="h-3.5 w-3.5 text-[#b07a2a]" /> stack inspector
                  </span>
                  <span className="rounded-full bg-black/[0.05] px-2 py-0.5 text-[10px] text-muted-foreground">
                    what actually ran
                  </span>
                </div>
                <div className="mt-3 space-y-2 font-mono text-[10.5px] leading-4 text-muted-foreground">
                  <p className="flex items-center justify-between rounded-[8px] bg-black/[0.035] px-2.5 py-1.5">
                    <span>hedra · video job</span> <span className="text-foreground/60">demo_job_video_1</span>
                  </p>
                  <p className="flex items-center justify-between rounded-[8px] bg-black/[0.035] px-2.5 py-1.5">
                    <span>hedra · image asset</span> <span className="text-foreground/60">demo_asset_image_1</span>
                  </p>
                  <p className="flex items-center justify-between rounded-[8px] bg-black/[0.035] px-2.5 py-1.5">
                    <span>firecrawl · markdown</span> <span className="text-foreground/60">stored</span>
                  </p>
                </div>
                <div className="mt-3 flex items-center gap-1.5 text-[11px] text-muted-foreground">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#6378fd] animate-pulse-dot" />
                  live event log streams in
                </div>
              </div>
              <div className="mt-8">
                <h3 className="text-lg font-medium tracking-tight sm:text-xl">see exactly what ran</h3>
                <p className="mt-1.5 max-w-md text-[14px] leading-6 text-foreground/65">
                  every hedra job id, firecrawl scrape and pipeline event is in the stack
                  inspector, one click from the studio.
                </p>
              </div>
            </article>
          </div>
        </section>

        {/* stack */}
        <section id="stack" className="scroll-mt-24 px-4 sm:px-6">
          <div className="mx-auto max-w-shell border-t border-black/[0.07] py-16 md:py-24">
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-[11px] uppercase tracking-[0.22em] text-muted-foreground">
                the partner stack
              </p>
              <h2 className="mt-3 text-balance font-serif text-3xl lowercase tracking-tight sm:text-5xl">
                three partners, no plumbing
              </h2>
              <p className="mx-auto mt-4 max-w-xl text-balance text-[15px] leading-7 text-muted-foreground">
                launchcut is a thin, honest wrapper: convex runs the backend, firecrawl reads
                the page, hedra makes the video.
              </p>
            </div>

            <div className="mt-12 grid gap-4 sm:grid-cols-3">
              {PARTNERS.map((partner) => (
                <article
                  key={partner.name}
                  className={`${partner.tone} flex min-h-[230px] flex-col justify-between rounded-[22px] border border-white/70 p-6 text-center`}
                >
                  <div>
                    <span className="mx-auto inline-flex rounded-full bg-white/70 px-2.5 py-1 text-[10px] uppercase tracking-[0.16em] text-foreground/55">
                      {partner.tag}
                    </span>
                    <h3 className="mt-4 text-2xl font-medium tracking-tight">{partner.name}</h3>
                    <p className="mx-auto mt-2 max-w-[250px] text-[13px] leading-6 text-foreground/65">
                      {partner.role}
                    </p>
                  </div>
                  <p className="mt-6 text-[11px] text-foreground/45">in production on launchcut</p>
                </article>
              ))}
            </div>

            <div className="mt-10 grid grid-cols-2 gap-3 lg:grid-cols-4">
              {MODELS.map((model, index) => (
                <div
                  key={model.name}
                  className={`${
                    index === 0
                      ? "glow-card-blue"
                      : index === 1
                        ? "glow-card-peach"
                        : index === 2
                          ? "glow-card-mint"
                          : "glow-card-sand"
                  } rounded-[16px] border border-white/70 px-4 py-5 text-center`}
                >
                  <p className="text-[10px] uppercase tracking-[0.18em] text-foreground/45">{model.job}</p>
                  <p className="mt-1.5 font-mono text-[11.5px] font-medium leading-4 sm:text-[13px]">{model.name}</p>
                </div>
              ))}
            </div>
            <p className="mt-5 text-center text-[12px] text-muted-foreground">
              frontend: next.js on vercel · models: glm-5.3, gpt-image-2, kling-25-turbo, elevenlabs
            </p>
          </div>
        </section>

        {/* faq */}
        <section id="faq" className="mx-auto max-w-shell scroll-mt-24 px-4 sm:px-6 md:py-8">
          <div className="grid gap-10 border-t border-black/[0.07] py-14 md:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] md:py-20">
            <div>
              <h2 className="inline-flex items-center rounded-[22px] border border-black/[0.05] bg-white px-6 py-3 font-serif text-3xl lowercase tracking-tight shadow-[0_24px_48px_-32px_rgba(35,30,20,0.45)] sm:text-4xl">
                questions?
              </h2>
              <p className="mt-5 max-w-xs text-[14px] leading-6 text-muted-foreground">
                we&apos;re here to make it clear. still stuck? the repo is open and the studio
                shows every step it takes.
              </p>
              <a
                href="https://github.com/MisbahAnsar/LaunchCut"
                target="_blank"
                rel="noreferrer"
                className="mt-5 inline-flex items-center gap-1.5 text-[13px] font-medium underline-offset-4 hover:underline"
              >
                read the source <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            </div>
            <div className="divide-y divide-black/[0.08] border-y border-black/[0.08]">
              {FAQS.map((item, index) => (
                <details key={item.q} className="group py-5" open={index === 0}>
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[15px] font-medium [&::-webkit-details-marker]:hidden">
                    {item.q}
                    <span className="text-muted-foreground transition-transform group-open:rotate-45">
                      <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden>
                        <path d="M7 1v12M1 7h12" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
                      </svg>
                    </span>
                  </summary>
                  <p className="mt-3 max-w-xl pr-6 text-[14px] leading-6 text-muted-foreground">
                    {item.a}
                  </p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* cta */}
        <section className="px-4 pb-10 pt-6 sm:px-6">
          <div className="glow-cta relative mx-auto max-w-shell overflow-hidden rounded-[32px] border border-white/70 px-6 py-20 text-center sm:py-28">
            <p className="text-[11px] uppercase tracking-[0.22em] text-foreground/50">one paste away</p>
            <h2 className="mx-auto mt-4 max-w-2xl text-balance font-serif text-4xl lowercase leading-[1.05] tracking-tight sm:text-6xl">
              ready to make your cut?
            </h2>
            <p className="mx-auto mt-5 max-w-md text-balance text-[15px] leading-7 text-foreground/65">
              paste a link, or start with a showcase reel. no account, no keys needed to try
              the studio.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-2.5">
              <a
                href="#top"
                className="inline-flex h-12 items-center gap-2 rounded-full bg-ink px-6 text-[14px] font-medium text-white transition-transform hover:-translate-y-0.5"
              >
                make a cut <ArrowRight className="h-4 w-4" />
              </a>
              <a
                href="#studio"
                className="inline-flex h-12 items-center gap-2 rounded-full border border-black/10 bg-white/80 px-6 text-[14px] font-medium text-foreground backdrop-blur transition-colors hover:border-black/25"
              >
                <Film className="h-4 w-4" /> open the studio
              </a>
            </div>
          </div>
        </section>
      </main>

      <footer className="px-4 pb-5 sm:px-6">
        <div className="mx-auto max-w-shell rounded-[28px] border border-black/[0.06] bg-white/80 px-6 py-8 backdrop-blur sm:px-8">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <div className="flex items-center gap-2.5 text-[15px] font-medium tracking-tight">
                <span className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-ink text-white">
                  <Clapperboard className="h-4 w-4" strokeWidth={2.2} />
                </span>
                launchcut
              </div>
              <p className="mt-2 max-w-xs text-[13px] leading-6 text-muted-foreground">
                paste a link. get a launch video. built for convex build break week 2.
              </p>
            </div>
            <div className="flex flex-wrap gap-x-10 gap-y-4 text-[13px]">
              <div className="space-y-2">
                <p className="text-[11px] uppercase tracking-[0.16em] text-muted-foreground">product</p>
                <a href="#studio" className="block text-foreground/75 hover:text-foreground">studio</a>
                <a href="#how" className="block text-foreground/75 hover:text-foreground">how it works</a>
                <a href="#stack" className="block text-foreground/75 hover:text-foreground">the stack</a>
              </div>
              <div className="space-y-2">
                <p className="text-[11px] uppercase tracking-[0.16em] text-muted-foreground">more</p>
                <a
                  href="https://github.com/MisbahAnsar/LaunchCut"
                  target="_blank"
                  rel="noreferrer"
                  className="block text-foreground/75 hover:text-foreground"
                >
                  github
                </a>
                <a
                  href="https://github.com/MisbahAnsar/LaunchCut/blob/main/hackathon.md"
                  target="_blank"
                  rel="noreferrer"
                  className="block text-foreground/75 hover:text-foreground"
                >
                  build log
                </a>
              </div>
            </div>
          </div>
          <div className="mt-8 flex flex-col gap-2 border-t border-black/[0.06] pt-5 text-[11px] text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
            <span>convex · firecrawl · hedra</span>
            <span>showcase reels are seeded · no api spend</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
