import { httpRouter } from "convex/server";
import { httpAction } from "./_generated/server";
import { internal } from "./_generated/api";
import { fetchWebhookPublicKey, getJob } from "./hedra";

const http = httpRouter();

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const copy = new ArrayBuffer(bytes.byteLength);
  new Uint8Array(copy).set(bytes);
  return copy;
}

function hexToBytes(hex: string): ArrayBuffer {
  const clean = hex.trim();
  const bytes = new Uint8Array(clean.length / 2);
  for (let i = 0; i < bytes.length; i += 1) {
    bytes[i] = Number.parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return toArrayBuffer(bytes);
}

function base64ToBytes(value: string): ArrayBuffer {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return toArrayBuffer(bytes);
}

async function sha256Hex(raw: string): Promise<string> {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(raw),
  );
  return [...new Uint8Array(digest)]
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

async function verifyHedraSignature(
  headers: Headers,
  rawBody: string,
): Promise<boolean> {
  const timestamp = headers.get("X-Hedra-Webhook-Timestamp");
  const webhookId = headers.get("X-Hedra-Webhook-Id");
  const event = headers.get("X-Hedra-Webhook-Event");
  const redelivery = headers.get("X-Hedra-Webhook-Redelivery");
  const signature = headers.get("X-Hedra-Webhook-Signature");
  if (!timestamp || !webhookId || !event || !redelivery || !signature) {
    return false;
  }
  if (Math.abs(Date.now() / 1000 - Number(timestamp)) > 300) {
    return false;
  }
  const publicKey = await fetchWebhookPublicKey();
  const canonical = [
    timestamp,
    webhookId,
    event,
    redelivery,
    await sha256Hex(rawBody),
  ].join("\n");
  const key = await crypto.subtle.importKey(
    "raw",
    base64ToBytes(publicKey),
    { name: "Ed25519" },
    false,
    ["verify"],
  );
  return await crypto.subtle.verify(
    "Ed25519",
    key,
    hexToBytes(signature),
    new TextEncoder().encode(canonical),
  );
}

http.route({
  path: "/hedra-webhook",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    const rawBody = await request.text();
    const ok = await verifyHedraSignature(request.headers, rawBody);
    if (!ok) {
      return new Response("invalid signature", { status: 401 });
    }
    const webhookId = request.headers.get("X-Hedra-Webhook-Id") ?? "";
    const redelivery = request.headers.get("X-Hedra-Webhook-Redelivery") === "true";
    const seen = await ctx.runQuery(internal.projects.seenWebhook, { webhookId });
    if (seen && !redelivery) {
      return new Response("ok", { status: 200 });
    }
    const payload = JSON.parse(rawBody) as {
      job_id?: string;
      status?: string;
      outputs?: Array<{
        asset_id?: string | null;
        url?: string | null;
        error?: { message?: string } | null;
      }>;
      error?: { message?: string } | null;
    };
    const jobId = payload.job_id ?? webhookId;
    let cost: number | undefined;
    try {
      const job = await getJob(jobId);
      cost = job.cost;
    } catch {
      cost = undefined;
    }
    if (!seen) {
      await ctx.runMutation(internal.projects.recordWebhook, {
        webhookId,
        jobId,
      });
    }
    await ctx.scheduler.runAfter(0, internal.jobs.applyJobResult, {
      jobId,
      status: payload.status ?? "COMPLETED",
      assetId: payload.outputs?.[0]?.asset_id ?? undefined,
      url: payload.outputs?.[0]?.url ?? undefined,
      cost,
      error: payload.error?.message ?? payload.outputs?.[0]?.error?.message,
    });
    return new Response("ok", { status: 200 });
  }),
});

export default http;
