"use client";

import { useAction, useMutation, useQuery } from "convex/react";
import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { Button } from "@/components/ui/button";
import { Studio } from "@/components/launch/studio";

const PRESETS = [
  { label: "convex.dev", url: "https://www.convex.dev" },
  { label: "heykiki.lol", url: "https://www.heykiki.lol" },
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

  useEffect(() => {
    if (demos && demos.length === 0) {
      void seed({});
    }
  }, [demos, seed]);

  useEffect(() => {
    if (!activeId && demos && demos[0]) {
      setActiveId(demos[0]._id);
    }
  }, [activeId, demos]);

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

  return (
    <main className="mx-auto max-w-6xl px-5 pb-24 pt-8">
      <header className="flex items-center justify-between rounded-full border border-border bg-white/70 px-4 py-2 backdrop-blur">
        <Link href="/" className="text-sm font-medium">
          launchcut
        </Link>
        <nav className="flex items-center gap-4 text-sm text-muted-foreground">
          <a href="#studio">studio</a>
          <a href="#steps">how it works</a>
        </nav>
      </header>

      <section className="mx-auto max-w-3xl pt-16 text-center">
        <p className="inline-flex rounded-full border border-border bg-white/80 px-3 py-1 text-xs text-muted-foreground">
          convex · hedra · firecrawl · no login
        </p>
        <h1 className="mt-6 font-serif text-6xl tracking-tight md:text-7xl">
          meet launchcut
        </h1>
        <p className="mx-auto mt-4 max-w-xl text-base leading-7 text-muted-foreground">
          paste a link. get a launch video. no logins, no timelines to wrestle.
        </p>
        <form
          onSubmit={onSubmit}
          className="mx-auto mt-8 flex max-w-xl items-center gap-2 rounded-full border border-border bg-white p-1.5 shadow-sm"
        >
          <input
            value={url}
            onChange={(event) => setUrl(event.target.value)}
            placeholder="https://your-product.com or a github repo"
            className="h-11 flex-1 bg-transparent px-4 text-sm outline-none"
          />
          <Button type="submit" disabled={busy} className="rounded-full px-5">
            {busy ? "reading…" : "make a cut"}
          </Button>
        </form>
        <div className="mt-3 flex justify-center gap-2">
          {PRESETS.map((preset) => (
            <button
              key={preset.url}
              type="button"
              className="rounded-full border border-border bg-white/80 px-3 py-1 text-xs text-muted-foreground"
              onClick={() => {
                const match = demos?.find((demo) => demo.url === preset.url);
                if (match) {
                  setActiveId(match._id);
                } else {
                  void start(preset.url);
                }
              }}
            >
              {preset.label}
            </button>
          ))}
        </div>
        {error ? <p className="mt-3 text-sm text-destructive">{error}</p> : null}
      </section>

      <section id="studio" className="mt-14">
        <div className="overflow-hidden rounded-[32px] border border-border bg-[#8ec8ea] p-3 shadow-sm md:p-5">
          <div className="rounded-[24px] bg-[#fbf8f3] p-4 md:p-6">
            <div className="mb-5 flex items-center justify-between gap-3">
              <p className="text-sm text-muted-foreground">
                a live demo. click around.
              </p>
              {activeId ? (
                <Link
                  href={`/project/${activeId}`}
                  className="text-sm underline underline-offset-4"
                >
                  open the full studio
                </Link>
              ) : null}
            </div>
            {demos && demos.length > 1 ? (
              <div className="mb-5 flex flex-wrap gap-2">
                {demos.map((demo) => (
                  <button
                    key={demo._id}
                    type="button"
                    onClick={() => setActiveId(demo._id)}
                    className={`rounded-full border px-3 py-1 text-xs ${
                      demo._id === activeId
                        ? "border-foreground bg-foreground text-background"
                        : "border-border bg-white text-muted-foreground"
                    }`}
                  >
                    {demo.title.toLowerCase()}
                  </button>
                ))}
              </div>
            ) : null}
            {activeId ? (
              <Studio projectId={activeId} />
            ) : (
              <p className="py-16 text-center text-sm text-muted-foreground">
                seeding the showcase reels…
              </p>
            )}
          </div>
        </div>
      </section>

      <section id="steps" className="mt-20 grid gap-6 md:grid-cols-4">
        {[
          ["01", "paste a link", "a product site or a github repo. no account."],
          ["02", "read the page", "firecrawl pulls the title, the copy, the colors."],
          ["03", "see the price", "hedra estimates the three scenes before anything runs."],
          ["04", "play the reel", "keyframes chain into clips, voice lands beside them."],
        ].map(([num, title, copy]) => (
          <div key={num} className="rounded-[24px] border border-border bg-white/70 p-5">
            <p className="text-xs tracking-[0.18em] text-muted-foreground">{num}</p>
            <h2 className="mt-3 font-serif text-2xl">{title}</h2>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">{copy}</p>
          </div>
        ))}
      </section>
    </main>
  );
}
