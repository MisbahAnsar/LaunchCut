export const FIRECRAWL_SCRAPE = "https://api.firecrawl.dev/v2/scrape";

/** The storyboard is built by rules in convex/storyboard.ts, not by a language model. */
export const STORYBOARD_ENGINE = "launchcut-rules";
export const CAPTURE_TOOL = "playwright";
export const COMPOSITING_TOOL = "ffmpeg";
export const VOICE_MODEL = "kokoro-tts";
/** Kokoro-82M voice used by tools/reels for rendered voiceover. */
export const VOICE_ID = "af_bella";

export const PIPELINE_FIELDS = {
  chatModel: STORYBOARD_ENGINE,
  imageModel: CAPTURE_TOOL,
  videoModel: COMPOSITING_TOOL,
  audioModel: VOICE_MODEL,
  voiceId: VOICE_ID,
} as const;
