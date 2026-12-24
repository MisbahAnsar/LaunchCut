# Hackathon log

- **Project:** LaunchCut
- **Event:** Build Break
- **What it does:** Paste a product URL or GitHub repo and get a 3-scene launch video with storyboard, Hedra cost estimate, and an in-browser reel.
- **Live app:** https://launchcut-ashy.vercel.app
- **Repo:** https://github.com/MisbahAnsar/LaunchCut
- **Frontend:** Vercel
- **Convex deployment:** https://useful-spoonbill-893.convex.cloud
- **Components:** none
- **Partner stack:** convex, firecrawl, hedra
- **Convex features:** schema, tables, indexes, queries, mutations, actions, HTTP actions, scheduled functions, realtime queries
- **Auth:** none
- **AI models:** glm-5.3, gpt-image-2, kling-25-turbo, elevenlabs-multilingual-v2
- **Started:** 2026-12-22T21:58:33Z
- **Last updated:** 2026-12-24T19:00:00Z

## Partner evidence

- **Convex:** schema, queries, mutations, actions, HTTP webhook, scheduler, and reactive studio UI (`convex/schema.ts`, `convex/projects.ts`, `convex/pipeline.ts`, `convex/jobs.ts`, `convex/http.ts`, `app/page.tsx`, `components/launch/studio.tsx`)
- **Firecrawl:** scrapes the submitted URL for markdown, title, description, OG image, and brand colors (`convex/firecrawl.ts`, `convex/models.ts`)
- **Hedra:** storyboard chat, cost estimates, image/video/speech jobs, `asset_id` chaining, and signed webhooks (`convex/hedra.ts`, `convex/pipeline.ts`, `convex/jobs.ts`, `convex/http.ts`, `convex/models.ts`)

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
