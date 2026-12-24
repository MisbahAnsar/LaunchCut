"use client";

import { useAction, useMutation, useQuery } from "convex/react";
import Link from "next/link";
import { FormEvent, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  CircleDollarSign,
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
  ShieldCheck,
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

const PRESETS = [
  { label: "convex.dev", url: "https://www.convex.dev", dot: "#f3b01c" },
  { label: "heykiki.lol", url: "https://www.heykiki.lol", dot: "#7ec8f0" },
];

const FEATURES = [
  {
    icon: Link2,
    title: "URL to storyboard",
    copy: "Paste a product page or a repo and get three scenes with prompts and a script.",
  },
  {
    icon: CircleDollarSign,
    title: "Priced upfront",
    copy: "A Hedra estimate for keyframes, clips and voice before anything runs.",
  },
  {
    icon: Layers,
    title: "Keyframe to motion",
    copy: "Each keyframe asset id chains straight into its video job.",
  },
  {
    icon: Mic,
    title: "Voiceover per scene",
    copy: "Every scene gets its own spoken line, stored beside the clip.",
  },
  {
    icon: Pencil,
    title: "Edit any line",
    copy: "Prompts and scripts save to Convex as you type and leave the field.",
  },
  {
    icon: Film,
    title: "Rerun one scene",
    copy: "Regenerate a single scene instead of paying for the whole reel again.",
  },
  {
    icon: Radio,
    title: "Live progress",
    copy: "Job status and events stream into the studio as they land.",
  },
  {
    icon: ShieldCheck,
    title: "Signed webhooks",
    copy: "Hedra callbacks hit a Convex HTTP action that checks the signature.",
  },
];

const PARTNERS = [
  {
    name: "Convex",
    role: "Database, queries, mutations, actions, HTTP webhook and scheduler",
    tag: "Realtime backend",
    tone: "tile-fade-blue",
  },
  {
    name: "Firecrawl",
    role: "Reads the page for markdown, title, description and brand colors",
    tag: "Page scrape",
    tone: "tile-fade-peach",
  },
  {
    name: "Hedra",
    role: "Storyboard chat, cost estimates, image, video and speech jobs",
    tag: "Generation",
    tone: "tile-fade-mint",
  },
];

const MODELS = [
  { name: "glm-5.3", job: "Storyboard", tone: "tile-fade-lilac" },
  { name: "gpt-image-2", job: "Keyframes", tone: "tile-fade-peach" },
  { name: "kling-25-turbo", job: "Motion", tone: "tile-fade-mint" },
  {
    name: "elevenlabs-multilingual-v2",
    job: "Voiceover",
    tone: "tile-fade-blue",
  },
];

const FAQS = [
  {
    q: "Do I need an account?",
    a: "No. Paste a link and the studio opens. There is no login, no credit card and nothing to install.",
  },
  {
    q: "Are the showcase reels made by Hedra?",
    a: "No. The two showcase reels are pre-rendered sample reels made for this page: motion graphics rendered frame by frame in a headless browser, with a local text-to-speech voice reading each seeded script. They show what the studio plays. Live projects run the real Firecrawl and Hedra pipeline.",
  },
  {
    q: "What does a reel cost?",
    a: "The three-scene showcase estimate is catalog math: about $0.158 for keyframes, $2.10 for clips and $0.036 for voice, roughly $2.29 total. Every live project shows its own Hedra estimate before you run it.",
  },
  {
    q: "What if the API keys aren't configured?",
    a: "The showcase reels still play, because they are seeded and make zero API calls. Pasting a live URL tells you plainly which key is missing instead of failing silently.",
  },
  {
    q: "How is a live reel made?",
    a: "Firecrawl reads the page, Hedra writes a three-scene storyboard, gpt-image-2 paints each keyframe, kling turns the keyframe into motion and ElevenLabs adds the voiceover. Convex keeps every job and event in sync as they finish.",
  },
  {
    q: "Is it open source?",
    a: "Yes. The code is on GitHub, built for Convex Build Break week 2 with Convex, Firecrawl and Hedra.",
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
    <Reveal className="mx-auto max-w-3xl text-center">
      {eyebrow ? (
        <p className="mb-3 text-[13px] font-medium uppercase tracking-[0.14em] text-ink/55">
          {eyebrow}
        </p>
      ) : null}
      <h2 className="text-balance text-[32px] font-medium leading-[1.15] tracking-[-0.02em] text-ink sm:text-[44px]">
        {title}
      </h2>
      {copy ? (
        <p className="mx-auto mt-4 max-w-2xl text-balance text-[17px] leading-7 text-ink/65 sm:text-[19px]">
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
      className="group relative aspect-video w-[300px] shrink-0 overflow-hidden rounded-[16px] bg-[#e9e4da] text-left shadow-[0_24px_44px_-30px_rgba(42,41,35,0.6)] ring-1 ring-black/[0.05] transition-transform duration-500 hover:-translate-y-1 sm:w-[440px] sm:rounded-[18px] lg:w-[512px]"
      aria-label={`Open the ${scene.brand} reel, scene ${scene.index + 1}, in the studio`}
    >
      <AutoVideo
        src={scene.preview}
        poster={scene.poster}
        label={`${scene.brand} sample reel, scene ${scene.index + 1}`}
        className="pointer-events-none absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
      />
      <span className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/60 via-black/0 to-black/0" />
      <span className="pointer-events-none absolute inset-x-4 bottom-3.5 flex items-end justify-between gap-3 text-white sm:inset-x-5 sm:bottom-4">
        <span className="min-w-0">
          <span className="block text-[15px] font-medium leading-tight sm:text-[17px]">
            {scene.brand} launch reel
          </span>
          <span className="mt-0.5 block truncate text-[12.5px] text-white/75 sm:text-[13.5px]">
            Scene 0{scene.index + 1} · {scene.title}
          </span>
        </span>
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/90 text-ink opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-visible:opacity-100">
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
    <div id="top" className="relative overflow-x-clip">
      <div
        className="glow-hero pointer-events-none absolute inset-x-0 top-0 h-[900px]"
        aria-hidden
      />
      <SiteHeader />

      <main className="relative">
        {/* hero */}
        <section className="relative px-4 pt-10 text-center sm:px-6 md:pt-16">
          <p className="animate-rise mx-auto inline-flex items-center gap-2.5 rounded-full border border-white/80 bg-white/60 px-4 py-2 text-[13px] text-ink/70 shadow-[0_10px_30px_-20px_rgba(42,41,35,0.5)] backdrop-blur">
            <span className="flex -space-x-1">
              <span className="h-2.5 w-2.5 rounded-full bg-[#f3b01c] ring-2 ring-white" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#ff7a45] ring-2 ring-white" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#6378fd] ring-2 ring-white" />
            </span>
            Built on Convex, Firecrawl and Hedra · no login
          </p>

          <h1 className="animate-rise mx-auto mt-6 max-w-4xl text-balance text-[42px] font-medium leading-[1.08] tracking-[-0.035em] text-ink sm:text-[56px] md:text-[64px]">
            Paste a link. Get a{" "}
            <span className="font-serif text-[1.12em] font-normal italic tracking-[-0.01em] text-iris">
              launch video.
            </span>
          </h1>

          <p className="animate-rise mx-auto mt-5 max-w-2xl text-balance text-[17px] leading-7 text-ink/70 sm:text-[21px] sm:leading-8">
            LaunchCut reads your product page, writes a three-scene storyboard,
            prices it before anything runs, and plays the reel with voiceover.
          </p>

          <form
            onSubmit={onSubmit}
            className="animate-rise mx-auto mt-9 max-w-[760px] text-left"
          >
            <div className="rounded-[22px] border border-black/[0.06] bg-white p-3 shadow-[0_24px_60px_-34px_rgba(42,41,35,0.45)] transition-shadow focus-within:shadow-[0_0_0_4px_rgba(99,120,253,0.14),0_24px_60px_-34px_rgba(42,41,35,0.45)] sm:p-3.5">
              <label className="flex items-center gap-3 px-2 pt-1.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] border border-black/[0.07] text-ink/50">
                  <Link2 className="h-[18px] w-[18px]" />
                </span>
                <input
                  value={url}
                  onChange={(event) => setUrl(event.target.value)}
                  placeholder="Paste a product URL or a GitHub repo"
                  aria-label="Product URL or GitHub repo"
                  inputMode="url"
                  className="h-12 w-full bg-transparent text-[16px] text-ink outline-none placeholder:text-ink/40 sm:text-[17px]"
                />
              </label>
              <div className="mt-3 flex items-center justify-between gap-2 pl-1">
                <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                  <span className="hidden pl-1 pr-1 text-[13px] text-ink/45 sm:inline">
                    Or play a sample:
                  </span>
                  {PRESETS.map((preset) => (
                    <button
                      key={preset.url}
                      type="button"
                      onClick={() => openDemo(preset.url)}
                      className="inline-flex h-9 items-center gap-2 rounded-full border border-black/[0.08] bg-white px-3.5 text-[13.5px] text-ink/75 transition-colors hover:border-black/20 hover:bg-black/[0.02] hover:text-ink"
                    >
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: preset.dot }}
                      />
                      {preset.label}
                    </button>
                  ))}
                </div>
                <button
                  type="submit"
                  disabled={busy}
                  aria-label="Make a cut"
                  className="inline-flex h-11 shrink-0 items-center gap-2 rounded-full bg-ink px-4 text-[15px] font-medium text-white transition-[transform,background-color] hover:-translate-y-px hover:bg-black disabled:translate-y-0 disabled:opacity-60 sm:px-5"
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
                className="mt-3 flex items-start gap-2.5 rounded-2xl border border-[#ecc8bf] bg-[#fdf2ee] px-4 py-3 text-[14px] leading-6 text-[#8a3a2c]"
              >
                <AlertCircle className="mt-1 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            ) : null}
          </form>

          {/* hero reel */}
          <div className="animate-rise relative mx-auto mt-14 max-w-[1080px] md:mt-16">
            <div className="shadow-frame overflow-hidden rounded-[22px] bg-white/90 p-1.5 backdrop-blur sm:rounded-[28px] sm:p-2">
              <div className="flex items-center gap-3 px-3 py-2 sm:px-4 sm:py-2.5">
                <span className="flex gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#ff6058]/80" />
                  <span className="h-2.5 w-2.5 rounded-full bg-[#ffbd2e]/80" />
                  <span className="h-2.5 w-2.5 rounded-full bg-[#28c840]/80" />
                </span>
                <span className="mx-auto flex max-w-[360px] flex-1 items-center justify-center gap-1.5 truncate rounded-full bg-black/[0.04] px-3 py-1 text-[12px] text-ink/55">
                  <Film className="h-3 w-3" /> launchcut · sample reels
                </span>
                <span className="hidden w-[46px] sm:block" />
              </div>
              <div className="relative aspect-video overflow-hidden rounded-[16px] bg-[#e9e4da] sm:rounded-[20px]">
                <AutoVideo
                  src="/demo/hero-montage.mp4"
                  poster="/demo/hero-montage.webp"
                  label="LaunchCut sample reels montage"
                  eager
                  className="absolute inset-0 h-full w-full object-cover"
                />
                <span className="pointer-events-none absolute bottom-3 left-3 rounded-full bg-black/50 px-3 py-1.5 text-[12px] text-white/90 backdrop-blur-md sm:bottom-4 sm:left-4">
                  Pre-rendered sample reels for the showcase
                </span>
              </div>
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
        <p className="mx-auto mt-5 max-w-xl px-4 text-center text-[14px] text-ink/55">
          Six scenes from two sample reels. Hover to pause, click any scene to
          open its reel in the studio.
        </p>

        <HowItWorks />

        {/* showcase */}
        <section
          id="showcase"
          className="mx-auto max-w-shell px-4 pb-6 sm:px-6"
        >
          <SectionHeading
            eyebrow="Sample reels"
            title="Two launch reels, three scenes each"
            copy="Each scene has a storyboard prompt, a motion note and a voiceover script. These two were pre-rendered for the showcase so they play with zero API spend."
          />
          <Reveal className="mt-10 flex justify-center">
            <div
              role="tablist"
              aria-label="Sample reels"
              className="inline-flex rounded-full border border-black/[0.07] bg-white p-1 shadow-soft"
            >
              {REELS.map((reel) => (
                <button
                  key={reel.key}
                  type="button"
                  role="tab"
                  aria-selected={reelTab === reel.key}
                  onClick={() => setReelTab(reel.key)}
                  className={`rounded-full px-5 py-2 text-[15px] transition-colors ${
                    reelTab === reel.key
                      ? "bg-ink text-white"
                      : "text-ink/65 hover:text-ink"
                  }`}
                >
                  {reel.brand}
                </button>
              ))}
            </div>
          </Reveal>
          <p className="mx-auto mt-4 w-fit rounded-full bg-black/[0.04] px-4 py-1.5 text-center text-[13px] text-ink/60">
            {tabReel.host} · {tabReel.blurb}
          </p>
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {tabScenes.map((scene, index) => (
              <Reveal
                key={scene.id}
                delay={index * 90}
                as="article"
                className="group flex flex-col overflow-hidden rounded-[22px] border border-black/[0.06] bg-white shadow-soft transition-shadow hover:shadow-lift"
              >
                <div className="relative aspect-video overflow-hidden bg-[#e9e4da]">
                  <AutoVideo
                    src={scene.preview}
                    poster={scene.poster}
                    label={`${scene.brand} scene ${index + 1}`}
                    className="absolute inset-0 h-full w-full object-cover"
                  />
                  <span className="absolute left-3 top-3 rounded-full bg-white/90 px-2.5 py-1 text-[12px] font-medium text-ink backdrop-blur">
                    Scene 0{index + 1}
                  </span>
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <p className="text-[13px] font-medium text-ink/50">
                    {scene.title}
                  </p>
                  <p className="mt-2 flex-1 text-pretty text-[17px] leading-7 text-ink">
                    &ldquo;{scene.script}&rdquo;
                  </p>
                  <button
                    type="button"
                    onClick={() => openDemo(scene.url)}
                    className="mt-5 inline-flex w-fit items-center gap-1.5 text-[14px] font-medium text-ink underline-offset-4 hover:underline"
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
        <section id="studio" className="relative px-4 pt-20 sm:px-6 md:pt-28">
          <SectionHeading
            eyebrow="The studio, live"
            title="Not a mockup. It's running."
            copy="Every scene, cost and event below comes straight from Convex. Play a reel with sound, edit a prompt, open the stack inspector."
          />
          <div ref={studioRef} className="mx-auto mt-10 max-w-shell">
            <div className="flex flex-wrap items-center justify-between gap-3 px-1 pb-3">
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
                    className={`inline-flex h-10 items-center gap-2 rounded-full border px-4 text-[14px] transition-colors ${
                      demo._id === effectiveId
                        ? "border-ink bg-ink text-white"
                        : "border-black/10 bg-white text-ink/65 hover:border-black/20 hover:text-ink"
                    }`}
                  >
                    <Clapperboard className="h-4 w-4" />
                    {demo.title}
                  </button>
                ))}
                {demos === undefined ? (
                  <span className="inline-flex h-10 items-center gap-2 px-2 text-[14px] text-ink/50">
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

            <div className="shadow-frame overflow-hidden rounded-[28px] bg-white">
              <div className="flex items-center gap-3 border-b border-black/[0.06] px-4 py-3">
                <div className="flex gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#ff6058]/80" />
                  <span className="h-2.5 w-2.5 rounded-full bg-[#ffbd2e]/80" />
                  <span className="h-2.5 w-2.5 rounded-full bg-[#28c840]/80" />
                </div>
                <div className="mx-auto flex min-w-0 max-w-[420px] flex-1 items-center justify-center rounded-full bg-black/[0.04] px-3 py-1 text-[12px] text-ink/55">
                  <span className="truncate">
                    launchcut.studio/
                    {activeDemo ? activeDemo.title.toLowerCase() : "project"}
                  </span>
                </div>
                <span className="hidden items-center gap-1.5 text-[12px] text-ink/55 sm:inline-flex">
                  <span className="animate-pulse-dot h-1.5 w-1.5 rounded-full bg-emerald-500" />{" "}
                  live via Convex
                </span>
              </div>
              <div className="bg-[#fbfaf6] p-3 sm:p-6 md:p-8">
                {effectiveId ? (
                  <Studio projectId={effectiveId} />
                ) : (
                  <div className="flex min-h-[360px] flex-col items-center justify-center gap-3 text-[15px] text-ink/55">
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
        <section className="mx-auto max-w-shell px-4 pt-20 sm:px-6 md:pt-28">
          <SectionHeading
            eyebrow="More than a generator"
            title="Everything a launch reel needs, in one studio"
            copy="Small, honest building blocks. Each one maps to a Convex function you can read in the repo."
          />
          <div className="mt-12 grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-4">
            {FEATURES.map((feature, index) => {
              const Icon = feature.icon;
              return (
                <Reveal
                  key={feature.title}
                  delay={(index % 4) * 70}
                  as="article"
                  className="rounded-[18px] border border-black/[0.06] bg-white p-4 transition-[box-shadow,transform] duration-300 hover:-translate-y-0.5 hover:shadow-soft sm:rounded-[20px] sm:p-6"
                >
                  <span className="flex h-10 w-10 items-center justify-center rounded-[12px] border border-black/[0.07] bg-[#f6f5ff] text-iris">
                    <Icon className="h-5 w-5" />
                  </span>
                  <h3 className="mt-4 text-[15px] font-medium text-ink sm:mt-6 sm:text-[17px]">
                    {feature.title}
                  </h3>
                  <p className="mt-1.5 text-[13px] leading-5 text-ink/60 sm:text-[14.5px] sm:leading-6">
                    {feature.copy}
                  </p>
                </Reveal>
              );
            })}
          </div>
        </section>

        {/* stack */}
        <section
          id="stack"
          className="mx-auto max-w-shell px-4 pt-20 sm:px-6 md:pt-28"
        >
          <SectionHeading
            eyebrow="The partner stack"
            title="Three partners, four models, no plumbing"
            copy="Convex runs the backend, Firecrawl reads the page, Hedra routes the generation jobs."
          />
          <div className="mt-12 grid gap-3 md:grid-cols-3">
            {PARTNERS.map((partner, index) => (
              <Reveal
                key={partner.name}
                delay={index * 80}
                as="article"
                className={`${partner.tone} flex min-h-[220px] flex-col justify-between rounded-[22px] border border-black/[0.05] p-6`}
              >
                <span className="w-fit rounded-full border border-black/[0.06] bg-white px-3 py-1 text-[12px] font-medium text-ink/60">
                  {partner.tag}
                </span>
                <div>
                  <h3 className="text-[26px] font-medium tracking-[-0.02em] text-ink">
                    {partner.name}
                  </h3>
                  <p className="mt-1.5 max-w-[300px] text-[14.5px] leading-6 text-ink/60">
                    {partner.role}
                  </p>
                </div>
              </Reveal>
            ))}
          </div>
          <div className="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
            {MODELS.map((model, index) => (
              <Reveal
                key={model.name}
                delay={index * 60}
                className={`${model.tone} rounded-[18px] border border-black/[0.05] px-4 py-6 text-center`}
              >
                <p className="text-[12px] font-medium uppercase tracking-[0.12em] text-ink/45">
                  {model.job}
                </p>
                <p className="mt-2 break-words font-mono text-[13px] font-medium text-ink sm:text-[14px]">
                  {model.name}
                </p>
              </Reveal>
            ))}
          </div>
          <p className="mt-5 text-center text-[13px] text-ink/50">
            Frontend on Vercel. Sample reels rendered with Playwright, ffmpeg
            and Kokoro TTS — see tools/reels in the repo.
          </p>
        </section>

        {/* faq */}
        <section
          id="faq"
          className="mx-auto max-w-shell px-4 pt-20 sm:px-6 md:pt-28"
        >
          <div className="grid gap-10 md:grid-cols-[minmax(0,0.75fr)_minmax(0,1.25fr)] md:gap-16">
            <Reveal>
              <h2 className="inline-flex rounded-[22px] bg-white px-7 py-4 text-[32px] font-medium tracking-[-0.02em] text-ink shadow-[0_24px_48px_-28px_rgba(42,41,35,0.4)] sm:text-[40px]">
                Questions?
              </h2>
              <p className="mt-6 max-w-sm text-[16px] leading-7 text-ink/60">
                Here to make it clear. The repo is open and the studio shows
                every step it takes.
              </p>
              <a
                href="https://github.com/MisbahAnsar/LaunchCut"
                target="_blank"
                rel="noreferrer"
                className="mt-5 inline-flex items-center gap-2 rounded-full border border-black/10 bg-white px-4 py-2 text-[14px] font-medium text-ink transition-colors hover:border-black/25"
              >
                <Github className="h-4 w-4" /> Read the source
              </a>
            </Reveal>
            <div className="divide-y divide-black/[0.08] border-y border-black/[0.08]">
              {FAQS.map((item, index) => (
                <details key={item.q} className="group py-5" open={index === 0}>
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded-lg text-[17px] font-medium text-ink [&::-webkit-details-marker]:hidden">
                    {item.q}
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-black/[0.08] bg-white text-ink/60 transition-transform duration-300 group-open:rotate-45">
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
                  <p className="mt-3 max-w-2xl pr-10 text-[15.5px] leading-7 text-ink/60">
                    {item.a}
                  </p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* cta */}
        <section className="px-4 pb-6 pt-20 sm:px-6 md:pt-28">
          <Reveal className="glow-cta relative mx-auto max-w-shell overflow-hidden rounded-[32px] border border-black/[0.04] px-6 py-20 text-center sm:py-28">
            <h2 className="mx-auto max-w-2xl text-balance text-[36px] font-medium leading-[1.1] tracking-[-0.03em] text-ink sm:text-[56px]">
              Ready to make your{" "}
              <span className="font-serif font-normal italic text-iris">
                cut?
              </span>
            </h2>
            <p className="mx-auto mt-5 max-w-md text-balance text-[17px] leading-7 text-ink/65">
              Paste a link, or start with a sample reel. No account and no keys
              needed to try the studio.
            </p>
            <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
              <a
                href="#top"
                className="inline-flex h-12 items-center gap-2 rounded-full bg-ink px-6 text-[15px] font-medium text-white transition-[transform,background-color] hover:-translate-y-px hover:bg-black"
              >
                Make a cut <ArrowRight className="h-4 w-4" />
              </a>
              <a
                href="#studio"
                className="inline-flex h-12 items-center gap-2 rounded-full border border-black/10 bg-white px-6 text-[15px] font-medium text-ink transition-colors hover:border-black/25"
              >
                <Play className="h-4 w-4 fill-current" /> Play a sample reel
              </a>
            </div>
          </Reveal>
        </section>
      </main>

      <footer className="px-4 pb-6 sm:px-6">
        <div className="mx-auto max-w-shell rounded-[28px] border border-black/[0.05] bg-white px-6 py-10 sm:px-10">
          <div className="flex flex-col gap-10 md:flex-row md:items-start md:justify-between">
            <div className="max-w-xs">
              <div className="flex items-center gap-2.5 text-[19px] font-semibold tracking-[-0.02em] text-ink">
                <LaunchCutMark /> LaunchCut
              </div>
              <p className="mt-3 text-[14.5px] leading-6 text-ink/60">
                Paste a link, get a launch video. Built for Convex Build Break
                week 2.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-x-16 gap-y-3 text-[14.5px] sm:grid-cols-3">
              <div className="space-y-2.5">
                <p className="text-[13px] font-medium text-ink">Product</p>
                <a
                  href="#showcase"
                  className="block text-ink/60 transition-colors hover:text-ink"
                >
                  Sample reels
                </a>
                <a
                  href="#how"
                  className="block text-ink/60 transition-colors hover:text-ink"
                >
                  How it works
                </a>
                <a
                  href="#studio"
                  className="block text-ink/60 transition-colors hover:text-ink"
                >
                  Studio
                </a>
              </div>
              <div className="space-y-2.5">
                <p className="text-[13px] font-medium text-ink">Stack</p>
                <a
                  href="#stack"
                  className="block text-ink/60 transition-colors hover:text-ink"
                >
                  Partners
                </a>
                <a
                  href="#faq"
                  className="block text-ink/60 transition-colors hover:text-ink"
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
                  className="block text-ink/60 transition-colors hover:text-ink"
                >
                  GitHub
                </a>
                <a
                  href="https://github.com/MisbahAnsar/LaunchCut/blob/main/hackathon.md"
                  target="_blank"
                  rel="noreferrer"
                  className="block text-ink/60 transition-colors hover:text-ink"
                >
                  Build log
                </a>
              </div>
            </div>
          </div>
          <div className="mt-10 flex flex-col gap-2 border-t border-black/[0.06] pt-6 text-[13px] text-ink/50 sm:flex-row sm:items-center sm:justify-between">
            <span>Convex · Firecrawl · Hedra</span>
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
