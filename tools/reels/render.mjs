// Renders LaunchCut's pre-rendered sample reels.
// Each scene is an HTML page in ./scenes driven by window.__seek(t). Playwright's
// headless Chromium captures every frame at 30fps, ffmpeg encodes h264 + AAC, and
// Kokoro-82M (tts.py) speaks the seeded voiceover script verbatim.
//
//   node tools/reels/render.mjs                 # everything
//   node tools/reels/render.mjs preview convex-1  # contact sheet only
//   node tools/reels/render.mjs scenes kiki-2     # re-render one scene
import { chromium } from "playwright";
import { spawn, execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "../..");
const BUILD = path.join(HERE, ".build");
const OUT = path.join(ROOT, "public/demo");
const FPS = 30;
const LEAD = 0.8;
const TAIL = 1.7;
const SCALE = 1.5;
const VOICES = { convex: "af_bella", kiki: "af_heart" };
const PADS = {
  convex: [130.81, 196.0, 246.94, 329.63, 392.0, 493.88],
  kiki: [174.61, 220.0, 261.63, 329.63, 392.0, 523.25],
};

fs.mkdirSync(BUILD, { recursive: true });
fs.mkdirSync(path.join(OUT, "previews"), { recursive: true });

function run(cmd, args, opts = {}) {
  return execFileSync(cmd, args, { stdio: ["ignore", "pipe", "inherit"], ...opts });
}

function seededScenes() {
  const seed = fs.readFileSync(path.join(ROOT, "convex/seed.ts"), "utf8");
  const re = /voiceoverScript:\s*"([^"]+)",[\s\S]*?video: "\/demo\/([\w-]+)\.mp4"/g;
  const scenes = {};
  for (const m of seed.matchAll(re)) {
    const id = m[2];
    scenes[id] = { script: m[1], voice: VOICES[id.split("-")[0]] };
  }
  return scenes;
}

function timing(id) {
  const raw = JSON.parse(fs.readFileSync(path.join(BUILD, `${id}.cues.json`), "utf8"));
  const cues = raw.cues.map((c) => ({ ...c, start: +(c.start + LEAD).toFixed(3), end: +(c.end + LEAD).toFixed(3) }));
  const duration = Math.round((LEAD + raw.duration + TAIL) * FPS) / FPS;
  return { cues, duration };
}

async function openScene(browser, id) {
  const { cues, duration } = timing(id);
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: SCALE });
  await page.addInitScript(({ cues, duration }) => {
    window.__cues = cues;
    window.__duration = duration;
  }, { cues, duration });
  await page.goto("file://" + path.join(HERE, "scenes", `${id}.html`));
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(() => window.__seek(0));
  await page.waitForTimeout(150);
  return { page, duration, cues };
}

async function renderFrames(browser, id) {
  const { page, duration } = await openScene(browser, id);
  const frames = Math.round(duration * FPS);
  const out = path.join(BUILD, `${id}.silent.mp4`);
  const ff = spawn("ffmpeg", [
    "-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", String(FPS), "-c:v", "mjpeg", "-i", "-",
    "-c:v", "libx264", "-preset", "slow", "-crf", "19", "-pix_fmt", "yuv420p", "-profile:v", "high",
    "-tune", "animation", out,
  ], { stdio: ["pipe", "inherit", "inherit"] });
  for (let i = 0; i < frames; i++) {
    await page.evaluate((t) => window.__seek(t), i / FPS);
    const buf = await page.screenshot({ type: "jpeg", quality: 95 });
    if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once("drain", r));
  }
  ff.stdin.end();
  await new Promise((r, j) => ff.on("close", (c) => (c === 0 ? r() : j(new Error(`ffmpeg ${c}`)))));
  await page.close();
  console.log(`frames ${id}: ${frames} @ ${FPS}fps -> ${duration}s`);
}

function pad(id, duration) {
  const notes = PADS[id.split("-")[0]];
  const tones = notes
    .map((f, i) => `${(0.9 - i * 0.09).toFixed(2)}*(sin(2*PI*${f}*t)+0.6*sin(2*PI*${(f * 1.003).toFixed(3)}*t+${i}))`)
    .join("+");
  const env = `min(1,t/1.8)*min(1,(${duration}-t)/1.4)*(0.82+0.18*sin(2*PI*0.21*t))`;
  return `aevalsrc='0.035*(${tones})*${env}':s=48000:d=${duration}`;
}

function audio(id) {
  const { duration } = timing(id);
  const voice = path.join(BUILD, `${id}.voice.wav`);
  const mix = path.join(BUILD, `${id}.mix.wav`);
  const vo = path.join(BUILD, `${id}.vo.wav`);
  const delay = Math.round(LEAD * 1000);
  run("ffmpeg", [
    "-y", "-loglevel", "error", "-i", voice, "-f", "lavfi", "-i", pad(id, duration),
    "-filter_complex",
    `[0:a]aresample=48000,highpass=f=70,acompressor=threshold=-20dB:ratio=3:attack=5:release=120,adelay=${delay}|${delay},apad,atrim=0:${duration},asplit=2[v1][v2];` +
      `[1:a]lowpass=f=1600,aecho=0.8:0.7:120|260:0.25|0.18,volume=0.5[bed];` +
      `[v1][bed]amix=inputs=2:normalize=0,loudnorm=I=-16:TP=-1.5:LRA=9[mix];` +
      `[v2]loudnorm=I=-16:TP=-1.5:LRA=9[vo]`,
    "-map", "[mix]", "-ar", "48000", mix, "-map", "[vo]", "-ar", "48000", vo,
  ]);
  run("ffmpeg", ["-y", "-loglevel", "error", "-i", vo, "-c:a", "libmp3lame", "-b:a", "96k", "-ac", "1", path.join(OUT, `${id}.mp3`)]);
}

function mux(id) {
  run("ffmpeg", [
    "-y", "-loglevel", "error", "-i", path.join(BUILD, `${id}.silent.mp4`), "-i", path.join(BUILD, `${id}.mix.wav`),
    "-c:v", "copy", "-c:a", "aac", "-b:a", "128k", "-ac", "2", "-shortest", "-movflags", "+faststart",
    path.join(OUT, `${id}.mp4`),
  ]);
}

async function still(browser, id) {
  const { page, duration } = await openScene(browser, id);
  const t = await page.evaluate((d) => window.__poster ?? d * 0.62, duration);
  await page.close();
  run("ffmpeg", [
    "-y", "-loglevel", "error", "-ss", String(t), "-i", path.join(OUT, `${id}.mp4`), "-frames:v", "1",
    "-vf", "scale=1280:720:flags=lanczos", path.join(OUT, `${id}.png`),
  ]);
  run("ffmpeg", [
    "-y", "-loglevel", "error", "-ss", String(t), "-i", path.join(OUT, `${id}.mp4`), "-frames:v", "1",
    "-vf", "scale=960:540:flags=lanczos", "-c:v", "libwebp", "-quality", "82", path.join(OUT, `${id}.webp`),
  ]);
  return t;
}

function preview(id, from, to) {
  const src = path.join(OUT, `${id}.mp4`);
  run("ffmpeg", [
    "-y", "-loglevel", "error", "-ss", String(from), "-t", String(to - from), "-i", src, "-an",
    "-vf", "scale=640:360:flags=lanczos,fps=30", "-c:v", "libx264", "-preset", "slow", "-crf", "28",
    "-pix_fmt", "yuv420p", "-movflags", "+faststart", path.join(OUT, "previews", `${id}.mp4`),
  ]);
}

async function contactSheet(browser, id, count = 12) {
  const { page, duration } = await openScene(browser, id);
  const dir = path.join(BUILD, `sheet-${id}`);
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir);
  for (let i = 0; i < count; i++) {
    const t = (duration * i) / (count - 1) - (i === count - 1 ? 0.05 : 0);
    await page.evaluate((t) => window.__seek(t), t);
    await page.screenshot({ path: path.join(dir, `${String(i).padStart(2, "0")}.jpg`), type: "jpeg", quality: 85 });
  }
  await page.close();
  const sheet = path.join(BUILD, `sheet-${id}.jpg`);
  run("ffmpeg", [
    "-y", "-loglevel", "error", "-framerate", "1", "-i", path.join(dir, "%02d.jpg"),
    "-vf", "scale=640:360,tile=3x4:padding=6:color=white", "-frames:v", "1", sheet,
  ]);
  console.log("sheet", sheet, "duration", duration);
}

function captions(ids) {
  const reels = {};
  for (const id of ids) {
    const { cues, duration } = timing(id);
    reels[`/demo/${id}.mp4`] = { duration, cues };
  }
  const body =
    "// Generated by tools/reels/render.mjs from the Kokoro voiceover timings. Do not edit by hand.\n" +
    "export type DemoCue = { start: number; end: number; text: string };\n\n" +
    "export const DEMO_REELS: Record<string, { duration: number; cues: DemoCue[] }> = " +
    JSON.stringify(reels, null, 2) +
    ";\n";
  fs.writeFileSync(path.join(ROOT, "lib/demo-reels.ts"), body);
}


const MONTAGE = [
  ["convex-1", (c) => c[0].start + 0.6],
  ["kiki-1", (c) => c[0].start - 0.1],
  ["convex-2", (c) => c[2].start + 0.5],
  ["kiki-2", (c) => c[0].start + 0.2],
  ["kiki-3", (c) => c[1].start - 0.2],
  ["convex-3", (c) => c[2].start + 0.1],
];
const SEG = 2.2;
const XF = 0.45;

function montage() {
  const inputs = [];
  const parts = [];
  MONTAGE.forEach(([id, at], i) => {
    const start = at(timing(id).cues);
    inputs.push("-ss", start.toFixed(3), "-t", String(SEG), "-i", path.join(OUT, `${id}.mp4`));
    parts.push(`[${i}:v]scale=1280:720:flags=lanczos,fps=30,format=yuv420p,setpts=PTS-STARTPTS[v${i}]`);
  });
  let last = "v0";
  let offset = 0;
  for (let i = 1; i < MONTAGE.length; i++) {
    offset += SEG - XF;
    parts.push(`[${last}][v${i}]xfade=transition=smoothleft:duration=${XF}:offset=${offset.toFixed(3)}[x${i}]`);
    last = `x${i}`;
  }
  const out = path.join(OUT, "hero-montage.mp4");
  run("ffmpeg", [
    "-y", "-loglevel", "error", ...inputs, "-filter_complex", parts.join(";"), "-map", `[${last}]`, "-an",
    "-c:v", "libx264", "-preset", "slow", "-crf", "26", "-pix_fmt", "yuv420p", "-profile:v", "high",
    "-movflags", "+faststart", out,
  ]);
  run("ffmpeg", ["-y", "-loglevel", "error", "-ss", "0.6", "-i", out, "-frames:v", "1", "-q:v", "3", path.join(OUT, "hero-montage.jpg")]);
  run("ffmpeg", ["-y", "-loglevel", "error", "-ss", "0.6", "-i", out, "-frames:v", "1", "-c:v", "libwebp", "-quality", "80", path.join(OUT, "hero-montage.webp")]);
  console.log("montage", out);
}

async function pool(items, size, fn) {
  const queue = [...items];
  await Promise.all(Array.from({ length: size }, async () => {
    while (queue.length) await fn(queue.shift());
  }));
}

const [mode = "all", ...only] = process.argv.slice(2);
const scripts = seededScenes();
fs.writeFileSync(path.join(BUILD, "scripts.json"), JSON.stringify(scripts, null, 2));
const ids = mode === "frame" ? [only[0]] : only.length ? only : Object.keys(scripts);
const needTts = ids.filter((id) => !fs.existsSync(path.join(BUILD, `${id}.cues.json`)) || mode === "tts" || mode === "all");
if (needTts.length) run("python3", [path.join(HERE, "tts.py"), ...needTts], { stdio: "inherit" });

const browser = await chromium.launch({ args: ["--font-render-hinting=none", "--disable-lcd-text"] });
if (mode === "preview") {
  for (const id of ids) await contactSheet(browser, id);
} else if (mode === "frame") {
  const [id, t] = only;
  const { page } = await openScene(browser, id);
  await page.evaluate((t) => window.__seek(t), Number(t));
  await page.screenshot({ path: path.join(BUILD, `frame-${id}-${t}.jpg`), type: "jpeg", quality: 90 });
  console.log(path.join(BUILD, `frame-${id}-${t}.jpg`));
} else {
  if (mode === "all" || mode === "scenes") {
    await pool(ids, 3, (id) => renderFrames(browser, id));
    for (const id of ids) {
      audio(id);
      mux(id);
    }
  }
  if (mode === "all" || mode === "scenes" || mode === "stills") {
    fs.mkdirSync(path.join(OUT, "previews"), { recursive: true });
    for (const id of ids) {
      await still(browser, id);
      const { duration } = timing(id);
      preview(id, 0.5, duration);
    }
    captions(Object.keys(scripts));
  }
  if (mode === "all" || mode === "montage") montage();
}
await browser.close();
