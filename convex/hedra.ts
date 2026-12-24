import { env } from "./_generated/server";
import {
  AUDIO_MODEL,
  HEDRA_API,
  IMAGE_INPUT,
  IMAGE_MODEL,
  VIDEO_INPUT,
  VIDEO_MODEL,
  VOICE_ID,
} from "./models";

type HedraErrorBody = {
  error?: { message?: string; code?: string };
};

function hedraKey(): string {
  const key = env.HEDRA_API_KEY;
  if (!key) {
    throw new Error("HEDRA_API_KEY is not set on this Convex deployment.");
  }
  return key;
}

async function hedraFetch(
  path: string,
  init: RequestInit & { auth?: "key" | "bearer" } = {},
): Promise<unknown> {
  const { auth = "key", ...rest } = init;
  const key = hedraKey();
  const headers = new Headers(rest.headers);
  headers.set(
    "Authorization",
    auth === "bearer" ? `Bearer ${key}` : `Key ${key}`,
  );
  if (rest.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  const response = await fetch(`${HEDRA_API}${path}`, { ...rest, headers });
  const text = await response.text();
  let body: unknown = null;
  if (text) {
    try {
      body = JSON.parse(text) as unknown;
    } catch {
      body = { raw: text };
    }
  }
  if (!response.ok) {
    const err = body as HedraErrorBody;
    throw new Error(
      err.error?.message ?? `Hedra ${path} failed with ${response.status}`,
    );
  }
  return body;
}

export async function chatStoryboard(prompt: string): Promise<string> {
  const body = (await hedraFetch("/chat/completions", {
    method: "POST",
    auth: "bearer",
    body: JSON.stringify({
      model: "glm-5.3",
      messages: [
        {
          role: "system",
          content:
            "You write short launch-video storyboards. Reply with JSON only.",
        },
        { role: "user", content: prompt },
      ],
      response_format: { type: "json_object" },
      reasoning_effort: "low",
      max_tokens: 4096,
    }),
  })) as {
    choices?: Array<{
      finish_reason?: string;
      message?: { content?: string | null };
    }>;
  };
  const choice = body.choices?.[0];
  const content = choice?.message?.content;
  if (!content) {
    throw new Error(
      `Hedra chat returned no storyboard (finish_reason=${choice?.finish_reason ?? "unknown"}).`,
    );
  }
  return content;
}

export async function estimateModel(
  model: string,
  input: Record<string, unknown>,
): Promise<{ cost: number; currency: string }> {
  const body = (await hedraFetch(`/models/${model}/estimate`, {
    method: "POST",
    body: JSON.stringify({ input }),
  })) as { cost?: number; currency?: string };
  if (typeof body.cost !== "number") {
    throw new Error(`Hedra estimate for ${model} did not return a cost.`);
  }
  return { cost: body.cost, currency: body.currency ?? "USD" };
}

export function imageInput(prompt: string): Record<string, unknown> {
  return { prompt, ...IMAGE_INPUT };
}

export function videoInput(
  prompt: string,
  assetId?: string,
): Record<string, unknown> {
  const input: Record<string, unknown> = { prompt, ...VIDEO_INPUT };
  if (assetId) {
    input.start_image = { source: "asset", asset_id: assetId };
  }
  return input;
}

export function audioInput(text: string): Record<string, unknown> {
  return {
    text,
    voice_id: VOICE_ID,
    language: "en",
    stability: 0.75,
    speed: 1,
  };
}

export async function submitJob(
  model: string,
  input: Record<string, unknown>,
  webhook?: string,
): Promise<{
  jobId: string;
  progress?: number;
  estimatedCompletionAt?: string;
}> {
  const payload: Record<string, unknown> = { input };
  if (webhook) {
    payload.webhook = webhook;
  }
  const body = (await hedraFetch(`/models/${model}`, {
    method: "POST",
    body: JSON.stringify(payload),
  })) as {
    job_id?: string;
    progress?: number;
    estimated_completion_at?: string | null;
  };
  if (!body.job_id) {
    throw new Error(`Hedra did not return a job id for ${model}.`);
  }
  return {
    jobId: body.job_id,
    progress: body.progress,
    estimatedCompletionAt: body.estimated_completion_at ?? undefined,
  };
}

export async function getJobStatus(jobId: string): Promise<{
  status: string;
  progress?: number;
  estimatedCompletionAt?: string;
}> {
  const body = (await hedraFetch(`/jobs/${jobId}/status`)) as {
    status?: string;
    progress?: number | null;
    estimated_completion_at?: string | null;
  };
  return {
    status: body.status ?? "IN_PROGRESS",
    progress: body.progress ?? undefined,
    estimatedCompletionAt: body.estimated_completion_at ?? undefined,
  };
}

export type HedraOutput = {
  status?: string;
  asset_id?: string | null;
  url?: string | null;
  error?: { message?: string } | null;
};

export async function getJob(jobId: string): Promise<{
  status: string;
  outputs: HedraOutput[];
  cost?: number;
  error?: { message?: string } | null;
}> {
  const body = (await hedraFetch(`/jobs/${jobId}`)) as {
    status?: string;
    outputs?: HedraOutput[];
    cost?: number | null;
    error?: { message?: string } | null;
  };
  return {
    status: body.status ?? "IN_PROGRESS",
    outputs: body.outputs ?? [],
    cost: typeof body.cost === "number" ? body.cost : undefined,
    error: body.error,
  };
}

export async function fetchWebhookPublicKey(): Promise<string> {
  const pinned = env.HEDRA_WEBHOOK_SECRET;
  if (pinned && pinned.length > 20 && !pinned.includes(" ")) {
    return pinned;
  }
  const body = (await hedraFetch("/webhooks/public-key")) as {
    public_key?: string;
  };
  if (!body.public_key) {
    throw new Error("Hedra did not return a webhook public key.");
  }
  return body.public_key;
}

export { AUDIO_MODEL, IMAGE_MODEL, VIDEO_MODEL };
