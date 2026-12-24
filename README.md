# LaunchCut

Paste a product URL or GitHub repo and get an editable 3-scene launch storyboard, a voiced preview right in the browser, and an MP4 via the built-in renderer.

- **Live app:** https://launchcut-ashy.vercel.app
- **Repo:** https://github.com/MisbahAnsar/LaunchCut
- **Partner stack:** Convex (schema, queries, mutations, actions, realtime studio), Firecrawl (URL scraping), Sentry (error monitoring, traces, session replay)
- **Built-in renderer:** Playwright + ffmpeg + Kokoro TTS (`tools/reels`)

### How a live URL works

1. **Scrape:** `convex/pipeline.ts` calls Firecrawl for markdown, title, description, OG image and brand colors. If `FIRECRAWL_API_KEY` is not set, the studio says so and keeps going with the URL alone.
2. **Storyboard:** `convex/storyboard.ts` builds three scenes (hook, product in action, CTA) with plain rules from what was scraped. No language model, no paid key. Every scene's on-screen text and voiceover line is editable in the studio and saves to Convex.
3. **Preview:** the studio plays the storyboard with `public/reels/storyboard.html`, rendered live in an iframe using the page's brand colors, with captions and the browser's speech synthesis reading each scene's line.
4. **MP4:** the same storyboard template is captured frame by frame by Playwright, encoded with ffmpeg and voiced with Kokoro TTS from the repo:

   ```
   npm install
   npx playwright install chromium
   pip install kokoro-onnx soundfile
   # model files from https://github.com/thewh1teagle/kokoro-onnx/releases (kokoro-v1.0.onnx, voices-v1.0.bin)
   # into ~/models, or point KOKORO_DIR at them
   npx convex run projects:get '{"projectId":"<id>"}'    # any deployment the CLI is pointed at
   node tools/reels/render.mjs --project <id>             # writes renders/<title>.mp4
   ```

   The studio shows the exact command for the project you are looking at, with a Copy button.

### Sentry

`sentry.client.config.ts`, `sentry.server.config.ts`, `sentry.edge.config.ts`, `instrumentation.ts`, `instrumentation-client.ts` and `app/global-error.tsx` initialise `@sentry/nextjs` from `NEXT_PUBLIC_SENTRY_DSN` / `SENTRY_DSN`. With no DSN everything is a no-op and the build passes. `lib/telemetry.ts` wraps the URL scrape, storyboard edits, scene rebuild and preview runs in `Sentry.startSpan` and reports failures with `Sentry.captureException`. Session replay is only attached when a DSN is set. Source maps upload only when `SENTRY_AUTH_TOKEN`, `SENTRY_ORG` and `SENTRY_PROJECT` are all set.

### Sample reels

The two showcase reels (Convex, HeyKiki) are pre-rendered sample reels made for the landing page, not paid-API output. Each scene is an HTML motion-graphics page in `tools/reels/scenes/`, captured frame by frame at 60fps with Playwright's headless Chromium and encoded with ffmpeg (h264 + AAC). The voiceover is the seeded script from `convex/seed.ts`, read by Kokoro-82M (Apache-2.0) running locally, over a synthesized music bed. Run `node tools/reels/render.mjs` (same dependencies as above) to re-render `public/demo/`. `node tools/verify/site.mjs <url>` checks the hero video, the filmstrip, and both reels in headless Chromium.

## Convex + Next.js starter

This is a [Convex](https://convex.dev/) project created with [`npm create convex`](https://www.npmjs.com/package/create-convex).

After the initial setup (<2 minutes) you'll have a working full-stack app using:

- Convex as your backend (database, server logic)
- [React](https://react.dev/) as your frontend (web page interactivity)
- [Next.js](https://nextjs.org/) for optimized web hosting and page routing
- [Tailwind](https://tailwindcss.com/) and [shadcn/ui](https://ui.shadcn.com/) for building great looking accessible UI fast

## Get started

If you just cloned this codebase and didn't use `npm create convex`, run:

```
npm install
npm run dev
```

If you're reading this README on GitHub and want to use this template, run:

```
npm create convex@latest -- -t nextjs-shadcn
```

## Learn more

To learn more about developing your project with Convex, check out:

- The [Tour of Convex](https://docs.convex.dev/get-started) for a thorough introduction to Convex principles.
- The rest of [Convex docs](https://docs.convex.dev/) to learn about all Convex features.
- [Stack](https://stack.convex.dev/) for in-depth articles on advanced topics.

## Join the community

Join thousands of developers building full-stack apps with Convex:

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

# Check out our [Next.js deployment documentation](https://nextjs.org/docs/deployment) for more details.

- Join the [Convex Discord community](https://convex.dev/community) to get help in real-time.
- Follow [Convex on GitHub](https://github.com/convex/), star and contribute to the open-source implementation of Convex.
