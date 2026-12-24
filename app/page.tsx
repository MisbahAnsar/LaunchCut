"use client";

import { useAction, useMutation, useQuery } from "convex/react";
import Link from "next/link";
import { FormEvent, useEffect, useRef, useState } from "react";
import {
  Activity,
  AlertCircle,
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  Clapperboard,
  Film,
  Github,
  Layers,
  Link2,
  Loader2,
  Mic,
  Pencil,
  Play,
  Radio,
  Sparkles,
} from "lucide-react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { HowItWorks } from "@/components/launch/how-it-works";
import { AutoVideo, Reveal } from "@/components/launch/media";
import {
  REELS,
  SHOWCASE,
  type ShowcaseScene,
} from "@/components/launch/showcase-data";
import { LaunchCutMark, SiteHeader } from "@/components/launch/site-header";
import { Studio } from "@/components/launch/studio";
import { breadcrumb, traced } from "@/lib/telemetry";

const PRESETS = [
  { label: "convex.dev", url: "https://www.convex.dev" },
  { label: "heykiki.lol", url: "https://www.heykiki.lol" },
];

const FEATURES = [
  {
    icon: Link2,
    title: "URL to storyboard",
    copy: "Paste a product page or a repo and get three scenes with prompts and a script.",
  },
  {
    icon: Clapperboard,
    title: "Built-in renderer",
    copy: "Render crisp launch reels with Playwright, ffmpeg, and Kokoro TTS — no prepaid video API wallet needed.",
  },
  {
    icon: Layers,
    title: "Keyframe to motion",
    copy: "Each scene is an HTML layout animated frame by frame, so the browser preview and the MP4 match.",
  },
  {
    icon: Mic,
    title: "Voiceover per scene",
    copy: "Every scene gets its own spoken line: browser speech in the preview, Kokoro TTS in the MP4.",
  },
  {
    icon: Pencil,
    title: "Edit any line",
    copy: "Prompts and scripts save to Convex as you type and leave the field.",
  },
  {
    icon: Film,
    title: "Rerun one scene",
    copy: "Replay the preview from any scene, or rebuild just that scene from the scrape.",
  },
  {
    icon: Radio,
    title: "Live progress",
    copy: "Scrape status, storyboard edits and events stream into the studio as they land.",
  },
  {
    icon: Activity,
    title: "Sentry observability",
    copy: "Studio errors, Firecrawl scrapes, and render runs stream to Sentry with traces and session replay.",
  },
];

const PARTNERS = [
  {
    name: "Convex",
    role: "Database, queries, mutations, actions, and live studio state.",
    tag: "Realtime backend",
  },
  {
    name: "Firecrawl",
    role: "Reads any product URL for markdown, metadata, and brand colors.",
    tag: "Page scrape",
  },
  {
    name: "Sentry",
    role: "Error monitoring, performance spans, and session replay across the studio.",
    tag: "Observability",
  },
];

const PIPELINE = [
  { name: "firecrawl-v2", job: "Scrape" },
  { name: "playwright", job: "Capture" },
  { name: "ffmpeg", job: "Compositing" },
  { name: "kokoro-tts", job: "Voiceover" },
];

const FAQS = [
  {
    q: "Do I need an account?",
    a: "No. Paste a link and the studio opens. There is no login, no credit card and nothing to install.",
  },
  {
    q: "How are the showcase reels made?",
    a: "They are pre-rendered sample reels made for this page: HTML motion graphics captured frame by frame with Playwright, encoded with ffmpeg, and voiced by Kokoro TTS running locally from each seeded script. No paid video API was used.",
  },
  {
    q: "What happens when I paste a URL?",
    a: "Firecrawl reads the page, then Convex builds a three-scene storyboard from it with plain rules, no language model. The studio plays a live preview of those scenes in your browser, voiced by your browser's speech synthesis. The full-quality MP4 comes from the built-in renderer in tools/reels, which you run from the repo.",
  },
  {
    q: "What does a reel cost?",
    a: "Nothing per reel. The preview runs in your browser and the renderer runs on your machine with open-source tools. The only outside service is Firecrawl, for reading the page.",
  },
  {
    q: "What if the API key isn't configured?",
    a: "The showcase reels still play, because they are seeded and make zero API calls. If the Firecrawl key is missing, pasting a URL tells you so plainly and builds a storyboard from the URL alone instead of failing silently.",
  },
  {
    q: "Is it open source?",
    a: "Yes. The code is on GitHub, built for Convex Build Break week 2 with Convex, Firecrawl and Sentry.",
  },
];

function friendlyError(err: unknown, fallback: string) {
  const raw = err instanceof Error ? err.message : fallback;
  const match = raw.match(/Uncaught Error: ([^\n]+)/);
  return match?.[1] ?? raw;
}

function SectionHeading({
  title,
  copy,
  eyebrow,
}: {
  title: string;
  copy?: string;
  eyebrow?: string;
}) {
  return (
    <Reveal className="max-w-[720px]">
      {eyebrow ? (
        <p className="mb-4 text-[13px] font-medium text-ink-muted">{eyebrow}</p>
      ) : null}
      <h2 className="text-balance text-[clamp(34px,4.6vw,56px)] font-medium leading-[1.02] tracking-[-0.045em] text-ink">
        {title}
      </h2>
      {copy ? (
        <p className="mt-5 max-w-[600px] text-pretty text-[17px] leading-[1.6] text-ink-soft">
          {copy}
        </p>
      ) : null}
    </Reveal>
  );
}

function StripCard({
  scene,
  onOpen,
}: {
  scene: ShowcaseScene;
  onOpen: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className="group relative aspect-video w-[300px] shrink-0 overflow-hidden rounded-[20px] bg-surface text-left shadow-media ring-1 ring-black/[0.06] transition-transform duration-500 hover:-translate-y-1 sm:w-[440px] lg:w-[512px]"
      aria-label={`Open the ${scene.brand} reel, scene ${scene.index + 1}, in the studio`}
    >
      <AutoVideo
        src={scene.preview}
        poster={scene.poster}
        label={`${scene.brand} sample reel, scene ${scene.index + 1}`}
        className="pointer-events-none absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
      />
      <span className="pointer-events-none absolute inset-x-3 bottom-3 flex items-center justify-between gap-3 sm:inset-x-4 sm:bottom-4">
        <span className="flex min-w-0 items-center gap-2 rounded-full bg-[#131316]/70 py-1.5 pl-3 pr-3.5 text-[13px] text-white backdrop-blur-md">
          <span className="shrink-0 font-semibold tracking-[-0.01em]">
            {scene.brand}
          </span>
          <span className="shrink-0 font-mono text-[12px] text-white/60">
            0{scene.index + 1}
          </span>
          <span className="truncate text-white/80">{scene.title}</span>
        </span>
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-ink opacity-0 shadow-hairline transition-opacity duration-300 group-hover:opacity-100 group-focus-visible:opacity-100">
          <Play className="ml-0.5 h-4 w-4 fill-current" />
        </span>
      </span>
    </button>
  );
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
  const [notice, setNotice] = useState<string | null>(null);
  const [reelTab, setReelTab] = useState<"convex" | "heykiki">("convex");
  const studioRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (demos && demos.length === 0) {
      void seed({});
    }
  }, [demos, seed]);

  async function start(nextUrl: string) {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await traced("studio.scrape", "ui.scrape", { url: nextUrl }, async () => {
        const projectId = await create({ url: nextUrl });
        setActiveId(projectId);
        breadcrumb("studio", "project created", { projectId });
        studioRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
        const result = await prepare({ projectId });
        if (result?.scrapeError) {
          breadcrumb("firecrawl", "scrape failed", { projectId, error: result.scrapeError });
          setNotice(result.scrapeError);
        }
      });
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

  function openDemo(demoUrl: string) {
    if (busy) {
      return;
    }
    const match = demos?.find((demo) => demo.url === demoUrl);
    if (match) {
      setActiveId(match._id);
      studioRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    } else {
      void start(demoUrl);
    }
  }

  const effectiveId = activeId ?? demos?.[0]?._id ?? null;
  const activeDemo = demos?.find((demo) => demo._id === effectiveId);
  const strip = [
    ...SHOWCASE.filter((_, i) => i % 3 === 0),
    ...SHOWCASE.filter((_, i) => i % 3 === 1),
    ...SHOWCASE.filter((_, i) => i % 3 === 2),
  ];
  const tabScenes = SHOWCASE.filter((scene) => scene.reel === reelTab);
  const tabReel = REELS.find((reel) => reel.key === reelTab) ?? REELS[0];

  return (
    <div id="top" className="relative overflow-x-clip bg-white">
      <SiteHeader />

      <main className="relative">
        {/* hero */}
        <section className="relative px-6 pt-12 text-center md:pt-20">
          <p className="animate-rise mx-auto inline-flex items-center rounded-full border border-line bg-white px-4 py-1.5 text-[13px] text-ink-soft shadow-hairline">
            Built on Convex, Firecrawl and Sentry · no login
          </p>

          <h1 className="animate-rise mx-auto mt-7 max-w-[980px] text-balance text-[clamp(48px,8vw,96px)] font-medium leading-[0.95] tracking-[-0.05em] text-ink">
            Paste a link. Get a{" "}
            <span className="font-serif font-normal italic tracking-[-0.02em] text-ink-soft">
              launch video.
            </span>
          </h1>

          <p className="animate-rise mx-auto mt-6 max-w-[620px] text-balance text-[17px] leading-[1.6] text-ink-soft">
            LaunchCut reads your product page, writes a three-scene storyboard
            you can edit, and plays a voiced preview right in the browser.
          </p>

          <form
            onSubmit={onSubmit}
            className="animate-rise mx-auto mt-10 max-w-[720px] text-left"
          >
            <div className="rounded-[22px] border border-line bg-white p-2.5 shadow-hairline transition-[border-color,box-shadow] focus-within:border-focus focus-within:shadow-[0_0_0_4px_rgb(47_123_242/0.14)] sm:p-3">
              <label className="flex items-center gap-3 px-2 pt-1">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[12px] border border-line bg-surface text-ink-muted">
                  <Link2 className="h-[18px] w-[18px]" />
                </span>
                <input
                  value={url}
                  onChange={(event) => setUrl(event.target.value)}
                  placeholder="Paste a product URL or a GitHub repo"
                  aria-label="Product URL or GitHub repo"
                  inputMode="url"
                  className="h-12 w-full bg-transparent text-[16px] text-ink outline-none placeholder:text-ink-muted"
                />
              </label>
              <div className="mt-2.5 flex items-center justify-between gap-2 pl-1">
                <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                  <span className="hidden px-1 text-[13px] text-ink-muted sm:inline">
                    Or play a sample:
                  </span>
                  {PRESETS.map((preset) => (
                    <button
                      key={preset.url}
                      type="button"
                      onClick={() => openDemo(preset.url)}
                      className="btn-secondary h-9 px-3.5 text-[13px] font-normal text-ink-soft hover:text-ink"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
                <button
                  type="submit"
                  disabled={busy}
                  aria-label="Make a cut"
                  className="btn-primary h-11 shrink-0 px-4 text-[15px] sm:px-5"
                >
                  {busy ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />{" "}
                      <span className="hidden sm:inline">Reading…</span>
                    </>
                  ) : (
                    <>
                      <span className="hidden sm:inline">Make a cut</span>{" "}
                      <ArrowUp className="h-4 w-4" />
                    </>
                  )}
                </button>
              </div>
            </div>
            {error ? (
              <div
                role="alert"
                className="mt-3 flex items-start gap-2.5 rounded-[12px] border border-line bg-white px-4 py-3 text-[14px] leading-[1.6] text-[#b42318] shadow-hairline"
              >
                <AlertCircle className="mt-1 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            ) : null}
            {notice ? (
              <div
                role="status"
                className="mt-3 flex items-start gap-2.5 rounded-[12px] border border-line bg-white px-4 py-3 text-[14px] leading-[1.6] text-ink-soft shadow-hairline"
              >
                <AlertCircle className="mt-1 h-4 w-4 shrink-0 text-[#b42318]" />
                <span>
                  <span className="text-[#b42318]">{notice}</span> LaunchCut
                  built a storyboard and preview from the URL alone.{" "}
                  <a
                    href="#studio"
                    className="font-medium text-ink underline underline-offset-4"
                  >
                    Open it in the studio
                  </a>
                </span>
              </div>
            ) : null}
          </form>

          {/* hero reel */}
          <div className="animate-rise relative mx-auto mt-14 max-w-[1080px] md:mt-20">
            <div className="relative aspect-video overflow-hidden rounded-[24px] bg-surface shadow-media ring-1 ring-black/[0.06]">
              <AutoVideo
                src="/demo/hero-montage.mp4"
                poster="/demo/hero-montage.webp"
                label="LaunchCut sample reels montage"
                eager
                className="absolute inset-0 h-full w-full object-cover"
              />
              <span className="pointer-events-none absolute bottom-3 left-3 rounded-full bg-[#131316]/70 px-3 py-1.5 text-[13px] text-white backdrop-blur-md sm:bottom-4 sm:left-4">
                Pre-rendered sample reels for the showcase
              </span>
            </div>
          </div>
        </section>

        {/* filmstrip */}
        <section
          aria-label="Sample reel scenes"
          className="marquee-wrap mask-fade-x relative mt-14 overflow-hidden md:mt-20"
        >
          <div
            className="animate-marquee flex w-max gap-3 px-2 sm:gap-4"
            style={{ ["--marquee-duration" as string]: "70s" }}
          >
            {[...strip, ...strip].map((scene, index) => (
              <StripCard
                key={`${scene.id}-${index}`}
                scene={scene}
                onOpen={() => openDemo(scene.url)}
              />
            ))}
          </div>
        </section>
        <p className="mx-auto mt-6 max-w-xl px-6 text-center text-[13px] text-ink-muted">
          Six scenes from two sample reels. Hover to pause, click any scene to
          open its reel in the studio.
        </p>

        <HowItWorks />

        {/* showcase */}
        <section
          id="showcase"
          className="mx-auto max-w-shell px-6 py-16 md:py-24"
        >
          <SectionHeading
            eyebrow="Sample reels"
            title="Two launch reels, three scenes each"
            copy="Each scene has a storyboard prompt, a motion note and a voiceover script. These two were pre-rendered for the showcase so they play with zero API spend."
          />
          <Reveal className="mt-12 flex flex-wrap items-center gap-3 md:mt-14">
            <div
              role="tablist"
              aria-label="Sample reels"
              className="inline-flex rounded-full border border-line bg-surface p-1"
            >
              {REELS.map((reel) => (
                <button
                  key={reel.key}
                  type="button"
                  role="tab"
                  aria-selected={reelTab === reel.key}
                  onClick={() => setReelTab(reel.key)}
                  className={`rounded-full px-5 py-2 text-[14px] font-medium transition-[background-color,color,box-shadow] ${
                    reelTab === reel.key
                      ? "bg-white text-ink shadow-[0_0_0_1px_#e9e9e5,0_1px_2px_rgb(0_0_0/0.06)]"
                      : "text-ink-muted hover:text-ink"
                  }`}
                >
                  {reel.brand}
                </button>
              ))}
            </div>
            <p className="text-[13px] text-ink-muted">
              <span className="font-mono text-[12px]">{tabReel.host}</span> ·{" "}
              {tabReel.blurb}
            </p>
          </Reveal>
          <div className="mt-6 grid gap-4 md:grid-cols-3">
            {tabScenes.map((scene, index) => (
              <Reveal
                key={scene.id}
                delay={index * 90}
                as="article"
                className="group flex flex-col overflow-hidden rounded-[22px] border border-line bg-white shadow-hairline transition-colors hover:border-[#dcdcd6]"
              >
                <div className="relative aspect-video overflow-hidden border-b border-line bg-surface">
                  <AutoVideo
                    src={scene.preview}
                    poster={scene.poster}
                    label={`${scene.brand} scene ${index + 1}`}
                    className="absolute inset-0 h-full w-full object-cover"
                  />
                  <span className="absolute left-3 top-3 rounded-full bg-white/90 px-2.5 py-1 font-mono text-[12px] text-ink backdrop-blur">
                    Scene 0{index + 1}
                  </span>
                </div>
                <div className="flex flex-1 flex-col p-6">
                  <p className="text-[13px] font-medium text-ink-muted">
                    {scene.title}
                  </p>
                  <p className="mt-2 flex-1 text-pretty text-[16px] leading-[1.6] text-ink">
                    &ldquo;{scene.script}&rdquo;
                  </p>
                  <button
                    type="button"
                    onClick={() => openDemo(scene.url)}
                    className="btn-secondary mt-6 h-10 w-fit px-4 text-[14px]"
                  >
                    Play with sound in the studio{" "}
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                  </button>
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        {/* studio */}
        <section id="studio" className="relative px-6 py-16 md:py-24">
          <div className="mx-auto max-w-shell">
            <SectionHeading
              eyebrow="The studio, live"
              title="Not a mockup. It's running."
              copy="Every scene and event below comes straight from Convex. Play a reel with sound, edit a line, open the stack inspector. Paste a link above to preview your own."
            />
          </div>
          <div ref={studioRef} className="mx-auto mt-12 max-w-shell md:mt-14">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4">
              <div
                className="flex flex-wrap items-center gap-1.5"
                role="tablist"
                aria-label="Projects"
              >
                {demos?.map((demo) => (
                  <button
                    key={demo._id}
                    type="button"
                    role="tab"
                    aria-selected={demo._id === effectiveId}
                    onClick={() => setActiveId(demo._id)}
                    className={`${
                      demo._id === effectiveId ? "btn-primary" : "btn-secondary"
                    } h-10 px-4 text-[14px]`}
                  >
                    <Clapperboard className="h-4 w-4" />
                    {demo.title}
                  </button>
                ))}
                {activeId && !demos?.some((demo) => demo._id === activeId) ? (
                  <button
                    type="button"
                    role="tab"
                    aria-selected
                    className="btn-primary h-10 px-4 text-[14px]"
                  >
                    <Link2 className="h-4 w-4" />
                    Your link
                  </button>
                ) : null}
                {demos === undefined ? (
                  <span className="inline-flex h-10 items-center gap-2 px-2 text-[14px] text-ink-muted">
                    <Loader2 className="h-4 w-4 animate-spin" /> Loading
                    projects…
                  </span>
                ) : null}
              </div>
              {effectiveId ? (
                <Link
                  href={`/project/${effectiveId}`}
                  className="inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-[14px] font-medium text-ink underline-offset-4 hover:underline"
                >
                  Open the full studio <ArrowUpRight className="h-4 w-4" />
                </Link>
              ) : null}
            </div>

            <div className="overflow-hidden rounded-[28px] border border-line bg-white shadow-hairline">
              <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3">
                <span className="min-w-0 truncate font-mono text-[12px] text-ink-muted">
                  launchcut.studio/
                  {activeDemo ? activeDemo.title.toLowerCase() : "your-link"}
                </span>
                <span className="inline-flex shrink-0 items-center gap-2 text-[13px] text-ink-muted">
                  <span className="animate-pulse-dot h-1.5 w-1.5 rounded-full bg-focus" />
                  Live via Convex
                </span>
              </div>
              <div className="bg-surface p-3 sm:p-6 md:p-8">
                {effectiveId ? (
                  <Studio projectId={effectiveId} />
                ) : (
                  <div className="flex min-h-[360px] flex-col items-center justify-center gap-3 text-[15px] text-ink-muted">
                    <Loader2 className="h-5 w-5 animate-spin" />
                    {demos === undefined
                      ? "Connecting to Convex…"
                      : "Seeding the sample reels…"}
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* features */}
        <section className="mx-auto max-w-shell px-6 py-16 md:py-24">
          <SectionHeading
            eyebrow="More than a generator"
            title="Everything a launch reel needs, in one studio"
            copy="Small, honest building blocks. Each one maps to a Convex function you can read in the repo."
          />
          <div className="mt-12 grid gap-3 sm:grid-cols-2 md:mt-14 lg:grid-cols-4">
            {FEATURES.map((feature, index) => {
              const Icon = feature.icon;
              return (
                <Reveal
                  key={feature.title}
                  delay={(index % 4) * 70}
                  as="article"
                  className="rounded-[22px] bg-surface p-6"
                >
                  <span className="flex h-10 w-10 items-center justify-center rounded-[12px] border border-line bg-white text-ink shadow-hairline">
                    <Icon className="h-[18px] w-[18px]" strokeWidth={1.75} />
                  </span>
                  <h3 className="mt-8 text-[18px] font-semibold tracking-[-0.02em] text-ink">
                    {feature.title}
                  </h3>
                  <p className="mt-2 text-[15px] leading-[1.6] text-ink-soft">
                    {feature.copy}
                  </p>
                </Reveal>
              );
            })}
          </div>
        </section>

        {/* stack */}
        <section id="stack" className="mx-auto max-w-shell px-6 py-16 md:py-24">
          <SectionHeading
            eyebrow="The partner stack"
            title="Three partners, one pipeline, no plumbing"
            copy="Convex runs the backend, Firecrawl reads the page, Sentry watches the studio. The renderer is open source in the repo."
          />
          <div className="mt-12 grid w-full grid-cols-1 gap-3 md:mt-14 md:grid-cols-3">
            {PARTNERS.map((partner, index) => (
              <Reveal
                key={partner.name}
                delay={index * 80}
                as="article"
                className="flex min-h-[220px] flex-col justify-between rounded-[22px] bg-surface p-6"
              >
                <span className="w-fit rounded-full border border-line bg-white px-3 py-1 text-[13px] text-ink-muted">
                  {partner.tag}
                </span>
                <div className="mt-10">
                  <h3 className="text-[22px] font-semibold tracking-[-0.02em] text-ink">
                    {partner.name}
                  </h3>
                  <p className="mt-2 max-w-[320px] text-[15px] leading-[1.6] text-ink-soft">
                    {partner.role}
                  </p>
                </div>
              </Reveal>
            ))}
          </div>
          <div className="mt-3 grid w-full grid-cols-2 gap-3 md:grid-cols-4">
            {PIPELINE.map((step, index) => (
              <Reveal
                key={step.name}
                delay={index * 60}
                className="rounded-[20px] border border-line bg-white px-5 py-5"
              >
                <p className="text-[13px] text-ink-muted">{step.job}</p>
                <p className="mt-1.5 break-words font-mono text-[13px] text-ink sm:text-[14px]">
                  {step.name}
                </p>
              </Reveal>
            ))}
          </div>
          <p className="mt-6 text-[13px] text-ink-muted">
            Frontend on Vercel. Built-in reel renderer powered by Playwright,
            ffmpeg, and Kokoro TTS — see tools/reels in the repo.
          </p>
        </section>

        {/* faq */}
        <section id="faq" className="mx-auto max-w-shell px-6 py-16 md:py-24">
          <div className="grid gap-10 md:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] md:gap-16">
            <Reveal>
              <h2 className="text-[clamp(34px,4.6vw,56px)] font-medium leading-[1.02] tracking-[-0.045em] text-ink">
                Questions?
              </h2>
              <p className="mt-5 max-w-sm text-[17px] leading-[1.6] text-ink-soft">
                Here to make it clear. The repo is open and the studio shows
                every step it takes.
              </p>
              <a
                href="https://github.com/MisbahAnsar/LaunchCut"
                target="_blank"
                rel="noreferrer"
                className="btn-secondary mt-6 h-10 px-4 text-[14px]"
              >
                <Github className="h-4 w-4" /> Read the source
              </a>
            </Reveal>
            <div className="divide-y divide-line border-y border-line">
              {FAQS.map((item, index) => (
                <details key={item.q} className="group py-5" open={index === 0}>
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded-[12px] text-[17px] font-medium tracking-[-0.01em] text-ink [&::-webkit-details-marker]:hidden">
                    {item.q}
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-line bg-white text-ink-muted shadow-hairline transition-transform duration-300 group-open:rotate-45">
                      <svg
                        width="12"
                        height="12"
                        viewBox="0 0 14 14"
                        fill="none"
                        aria-hidden
                      >
                        <path
                          d="M7 1v12M1 7h12"
                          stroke="currentColor"
                          strokeWidth="1.6"
                          strokeLinecap="round"
                        />
                      </svg>
                    </span>
                  </summary>
                  <p className="mt-3 max-w-2xl pr-10 text-[16px] leading-[1.6] text-ink-soft">
                    {item.a}
                  </p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* cta */}
        <section className="px-6 py-16 md:py-24">
          <Reveal className="relative mx-auto max-w-shell overflow-hidden rounded-[28px] border border-line bg-surface px-6 py-20 text-center sm:py-24">
            <h2 className="mx-auto max-w-2xl text-balance text-[clamp(34px,4.6vw,56px)] font-medium leading-[1.02] tracking-[-0.045em] text-ink">
              Ready to make your{" "}
              <span className="font-serif font-normal italic tracking-[-0.02em] text-ink-soft">
                cut?
              </span>
            </h2>
            <p className="mx-auto mt-5 max-w-md text-balance text-[17px] leading-[1.6] text-ink-soft">
              Paste a link, or start with a sample reel. No account and no keys
              needed to try the studio.
            </p>
            <a href="#top" className="btn-primary mt-10 h-12 px-6 text-[15px]">
              Make a cut <ArrowRight className="h-4 w-4" />
            </a>
          </Reveal>
        </section>
      </main>

      <footer className="px-6 pb-10">
        <div className="mx-auto max-w-shell border-t border-line pt-12">
          <div className="flex flex-col gap-10 md:flex-row md:items-start md:justify-between">
            <div className="max-w-xs">
              <div className="flex items-center gap-2.5 text-[18px] font-semibold tracking-[-0.03em] text-ink">
                <LaunchCutMark /> LaunchCut
              </div>
              <p className="mt-3 text-[14px] leading-[1.6] text-ink-soft">
                Paste a link, get a launch video. Built for Convex Build Break
                week 2.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-x-16 gap-y-3 text-[14px] sm:grid-cols-3">
              <div className="space-y-2.5">
                <p className="text-[13px] font-medium text-ink">Product</p>
                <a
                  href="#showcase"
                  className="block text-ink-soft transition-colors hover:text-ink"
                >
                  Sample reels
                </a>
                <a
                  href="#how"
                  className="block text-ink-soft transition-colors hover:text-ink"
                >
                  How it works
                </a>
                <a
                  href="#studio"
                  className="block text-ink-soft transition-colors hover:text-ink"
                >
                  Studio
                </a>
              </div>
              <div className="space-y-2.5">
                <p className="text-[13px] font-medium text-ink">Stack</p>
                <a
                  href="#stack"
                  className="block text-ink-soft transition-colors hover:text-ink"
                >
                  Partners
                </a>
                <a
                  href="#faq"
                  className="block text-ink-soft transition-colors hover:text-ink"
                >
                  FAQ
                </a>
              </div>
              <div className="space-y-2.5">
                <p className="text-[13px] font-medium text-ink">Source</p>
                <a
                  href="https://github.com/MisbahAnsar/LaunchCut"
                  target="_blank"
                  rel="noreferrer"
                  className="block text-ink-soft transition-colors hover:text-ink"
                >
                  GitHub
                </a>
                <a
                  href="https://github.com/MisbahAnsar/LaunchCut/blob/main/hackathon.md"
                  target="_blank"
                  rel="noreferrer"
                  className="block text-ink-soft transition-colors hover:text-ink"
                >
                  Build log
                </a>
              </div>
            </div>
          </div>
          <div className="mt-12 flex flex-col gap-2 border-t border-line pt-6 text-[13px] text-ink-muted sm:flex-row sm:items-center sm:justify-between">
            <span>Convex · Firecrawl · Sentry</span>
            <span className="inline-flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5" /> Sample reels are pre-rendered
              and seeded · no API spend
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
