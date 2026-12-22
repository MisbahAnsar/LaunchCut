# Hackathon log

- **Project:** LaunchCut
- **Event:** Build Break
- **What it does:** Paste a product URL or GitHub repo and get a 3-scene launch video with storyboard, Hedra cost estimate, and an in-browser reel.
- **Live app:** not deployed
- **Repo:** none
- **Frontend:** not deployed
- **Convex deployment:** not deployed
- **Components:** none
- **Partner stack:** convex, firecrawl, hedra
- **Convex features:** schema, tables, indexes, queries, mutations, actions, HTTP actions, scheduled functions, realtime queries
- **Auth:** none
- **AI models:** glm-5.3, gpt-image-2, kling-25-turbo, elevenlabs-multilingual-v2
- **Started:** 2026-12-22T21:39:02Z
- **Last updated:** 2026-12-22T21:54:12Z

## Partner evidence

- **Convex:** schema, queries, mutations, actions, HTTP webhook, scheduler, and reactive studio UI (`convex/schema.ts`, `convex/projects.ts`, `convex/pipeline.ts`, `convex/jobs.ts`, `convex/http.ts`, `app/page.tsx`, `components/launch/studio.tsx`)
- **Firecrawl:** scrapes the submitted URL for markdown, title, description, OG image, and brand colors (`convex/firecrawl.ts`, `convex/models.ts`)
- **Hedra:** storyboard chat, cost estimates, image/video/speech jobs, `asset_id` chaining, and signed webhooks (`convex/hedra.ts`, `convex/pipeline.ts`, `convex/jobs.ts`, `convex/http.ts`, `convex/models.ts`)

## Log

### 2026-12-23
Scaffolded a Next.js + shadcn Convex starter. Visitors can open Chat, see recent messages, and send a new one under a random name. Convex features: schema, tables, queries, mutations, realtime queries (`convex/schema.ts`, `convex/messages.ts`, `app/product/Chat/Chat.tsx`). No Git history yet, so start and update times come from source-file timestamps.

### 2026-12-22
Replaced the starter chat with LaunchCut. A visitor can paste a URL, inspect two seeded showcase reels, edit scene prompts, and play a 3-scene video with voiceover. Live projects scrape with Firecrawl, write a storyboard and cost estimate with Hedra, then chain keyframe `asset_id` into video while Convex stores job progress. Showcase costs are catalog math, not live Hedra estimates. Corrected Started to UTC; the earlier stamp used local time. No Git history yet. Convex features: schema, indexes, queries, mutations, actions, HTTP actions, scheduled functions, realtime queries (`convex/schema.ts`, `convex/seed.ts`, `convex/http.ts`, `app/page.tsx`).
