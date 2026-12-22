/** Model ids and request fields taken from live GET /v3/models/{id} on 2026-12-23. */
export const CHAT_MODEL = "glm-5.3";
export const IMAGE_MODEL = "gpt-image-2";
export const VIDEO_MODEL = "kling-25-turbo";
export const AUDIO_MODEL = "elevenlabs-multilingual-v2";
/** Lily — warm British narration, from GET /v3/models/elevenlabs-multilingual-v2/voices */
export const VOICE_ID = "voice_1e56590f-a173-4776-8459-ee3e78552a34";

export const IMAGE_INPUT = {
  aspect_ratio: "16:9",
  resolution: "1K",
  quality: "medium",
  output_format: "png",
} as const;

export const VIDEO_INPUT = {
  aspect_ratio: "16:9",
  resolution: "1080p",
  duration_ms: 10000,
} as const;

export const HEDRA_API = "https://api.hedra.com/v3";
export const FIRECRAWL_SCRAPE = "https://api.firecrawl.dev/v2/scrape";
