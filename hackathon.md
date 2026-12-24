# Hackathon log

- **Project:** LaunchCut
- **Event:** Build Break
- **What it does:** Paste a product URL or GitHub repo and get an editable 3-scene launch storyboard, a voiced browser preview, and an MP4 from a built-in Playwright + ffmpeg + Kokoro TTS renderer.
- **Live app:** https://launchcut-ashy.vercel.app
- **Repo:** https://github.com/MisbahAnsar/LaunchCut
- **Frontend:** Vercel
- **Convex deployment:** https://useful-spoonbill-893.convex.cloud
- **Components:** none
- **Partner stack:** convex, firecrawl, sentry
- **Convex features:** schema, tables, indexes, queries, mutations, actions, HTTP actions, scheduled functions, realtime queries
- **Auth:** none
- **AI models:** kokoro-82m (local text-to-speech, tools/reels); storyboard written by rules, no LLM
- **Started:** 2026-12-22T21:58:33Z
- **Last updated:** 2026-12-25T00:00:00Z

## Partner evidence

- **Convex:** schema, queries, mutations, actions, and the reactive studio UI; the deterministic storyboard builder runs as a Convex mutation (`convex/schema.ts`, `convex/projects.ts`, `convex/pipeline.ts`, `convex/storyboard.ts`, `convex/seed.ts`, `app/page.tsx`, `components/launch/studio.tsx`)
- **Firecrawl:** scrapes the submitted URL for markdown, title, description, OG image, and brand colors (`convex/firecrawl.ts`, `convex/pipeline.ts`, `convex/models.ts`)
- **Sentry:** `@sentry/nextjs` initialised in `sentry.client.config.ts`, `sentry.server.config.ts`, `sentry.edge.config.ts`, `instrumentation.ts`, `instrumentation-client.ts` and `app/global-error.tsx`, reading `NEXT_PUBLIC_SENTRY_DSN`; studio scrape, storyboard edits, scene rebuild and preview runs are wrapped in Sentry spans, breadcrumbs and `captureException` (`lib/telemetry.ts`, `app/page.tsx`, `components/launch/studio.tsx`, `components/launch/scene-preview.tsx`, `next.config.ts`). No DSN is configured yet, so the SDK is wired and no-ops until one is set.

## Log

### 2026-12-22
Scaffolded a Next.js + shadcn Convex starter. Visitors can open Chat, see recent messages, and send a new one under a random name. Convex features: schema, tables, queries, mutations, realtime queries (`convex/schema.ts`, `convex/messages.ts`, `app/product/Chat/Chat.tsx`). No Git history yet, so start and update times come from source-file timestamps.

### 2026-12-22
Replaced the starter chat with LaunchCut. A visitor can paste a URL, inspect two seeded showcase reels, edit scene prompts, and play a 3-scene video with voiceover. Live projects scrape with Firecrawl, write a storyboard and cost estimate with Hedra, then chain keyframe `asset_id` into video while Convex stores job progress. Showcase costs are catalog math, not live Hedra estimates. Corrected Started to UTC; the earlier stamp used local time. No Git history yet. Convex features: schema, indexes, queries, mutations, actions, HTTP actions, scheduled functions, realtime queries (`convex/schema.ts`, `convex/seed.ts`, `convex/http.ts`, `app/page.tsx`).

### 2026-12-24 - bd3b348
Deployed LaunchCut to production. The Next.js frontend runs on Vercel with NEXT_PUBLIC_CONVEX_URL pointing at the production Convex deployment, which serves the schema, queries, mutations, actions, and the signed POST /hedra-webhook HTTP action. The two seeded showcase reels (Convex, HeyKiki) load and play in the live studio at zero API spend. Firecrawl and Hedra API keys are pending, not configured on the production deployment, so live generation is code-wired but not verified end-to-end: submitting a URL currently shows a readable FIRECRAWL_API_KEY is not set error. Convex features: schema, indexes, queries, mutations, actions, HTTP actions, scheduled functions, realtime queries (convex/schema.ts, convex/pipeline.ts, convex/http.ts, convex/jobs.ts, app/page.tsx).

### 2026-12-24 - 8033f6b
Replaced the placeholder showcase clips with pre-rendered sample reels made for the showcase, not Hedra output. Each of the six seeded scenes is now an 8 s 1080p motion-graphics clip (animated product UI, kinetic type, camera moves) rendered frame by frame from HTML in headless Chromium with Playwright and encoded with ffmpeg. The voiceover is each scene's seeded script read by Kokoro-82M, a local open-weight TTS model, muxed into the clip over a synthesized pad; seed data is unchanged. The landing page now autoplays a hero montage and a playing scene filmstrip, and the studio player plays the reel gaplessly with sound, synced captions, seek and mute. Live Firecrawl and Hedra generation is unchanged and still waits on API keys (`tools/reels/render.mjs`, `tools/reels/scenes/`, `components/launch/reel-player.tsx`, `app/page.tsx`).

### 2026-12-24 - 4d6ce1d
Re-cut the six pre-rendered sample reels and the hero montage in a faster, beat-synced motion-graphics style. These are still samples made for the showcase, not Hedra output. Each scene is an HTML page captured frame by frame at 60 fps in headless Chromium and encoded with ffmpeg. Cuts land on a 112.5 BPM grid, on-screen words are timed to each spoken word (faster-whisper word timings over the Kokoro-82M voiceover), and the music and sound effects are synthesized locally in `tools/reels/music.py`, with no third-party audio. The seeded scripts and seed data are unchanged. The site header is now a floating glass pill. Past 40 px of scroll it narrows from 1200 to 940 px with a spring ease, and its tint and edge blur fade in. Anchors still land below it. Live Firecrawl and Hedra generation is unchanged and still waits on API keys (`tools/reels/`, `components/launch/site-header.tsx`, `app/globals.css`).

### 2026-12-24 - 17dcfac
Redesigned the frontend's visual system without changing behavior. The landing page, studio, stack inspector and project page now use a white page, `#f6f6f3` surfaces, `#e9e9e5` hairline borders and `#131316` ink. Type is Inter, with Instrument Serif italic kept for two emphasis words and Geist Mono for prices, model ids and timestamps. The cream background, purple accent, decorative gradients, pastel tiles, heavy shadows, fake browser chrome and wide-tracked uppercase labels are gone. Buttons are now solid or hairline pills, and one blue accent is used only for focus rings and live-status dots. The sample videos, the 70 s scene filmstrip, the studio player and all Convex calls are unchanged, and `tools/verify/site.mjs` now also checks that the filmstrip keeps its 70 s loop, pauses on hover and opens the studio on click (`app/globals.css`, `tailwind.config.ts`, `app/page.tsx`, `components/launch/`).

### 2026-12-25
Removed Hedra and replaced it with Sentry and the built-in renderer. Hedra needed a paid prepaid wallet, so no live generation depended on it; its API client, job poller, signed webhook HTTP route and model ids are gone. A pasted URL now runs Firecrawl for the scrape, then `convex/storyboard.ts` builds the three scenes with plain rules (no LLM key), and the studio plays a live browser preview of the storyboard rendered by `public/reels/storyboard.html` with the browser's speech synthesis. The full MP4 is rendered offline by `tools/reels/render.mjs --project <id>` (Playwright capture, ffmpeg encode, Kokoro-82M voice). Sentry (`@sentry/nextjs`) is wired through client, server and edge configs plus `app/global-error.tsx` using `NEXT_PUBLIC_SENTRY_DSN`, and is a no-op until a DSN is set. Landing page cards, FAQ and README now describe this stack (`convex/storyboard.ts`, `convex/pipeline.ts`, `public/reels/storyboard.html`, `tools/reels/render.mjs`, `lib/telemetry.ts`, `app/page.tsx`).
