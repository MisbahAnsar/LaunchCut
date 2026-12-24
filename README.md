# LaunchCut

Paste a product URL or GitHub repo and get a 3-scene launch video with a storyboard, Hedra cost estimate, and an in-browser reel.

- **Live app:** https://launchcut-ashy.vercel.app
- **Repo:** https://github.com/MisbahAnsar/LaunchCut
- **Partner stack:** Convex (schema, queries, mutations, actions, HTTP webhooks, realtime studio), Firecrawl (URL scraping), Hedra (storyboard, cost estimate, image/video/speech jobs)

### Sample reels

The two showcase reels (Convex, HeyKiki) are pre-rendered sample reels made for the landing page, not Hedra output. Each scene is an HTML motion-graphics page in `tools/reels/scenes/`, captured frame by frame at 30fps with Playwright's headless Chromium and encoded with ffmpeg (h264 + AAC). The voiceover is the seeded script from `convex/seed.ts`, read by Kokoro-82M (Apache-2.0) running locally, over a synthesized pad. Run `node tools/reels/render.mjs` (needs ffmpeg and `pip install kokoro-onnx soundfile` with the Kokoro model files in `~/models`) to re-render `public/demo/`. `node tools/verify/site.mjs <url>` checks the hero video, the filmstrip, and both reels in headless Chromium.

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
