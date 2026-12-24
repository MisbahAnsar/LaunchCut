// Renders LaunchCut's pre-rendered sample reels.
// Each scene is an HTML page in ./scenes driven by window.__seek(t). Playwright's
// headless Chromium captures every frame at 60fps, ffmpeg encodes h264 + AAC,
// Kokoro-82M (tts.py) speaks the seeded voiceover script verbatim, words.py aligns
// each word for kinetic type, and music.py synthesizes an original 112.5 BPM bed
// plus sound design on the cut points each scene exports in window.__sfx.
//
//   node tools/reels/render.mjs                 # everything
//   node tools/reels/render.mjs preview convex-1  # contact sheet only
//   node tools/reels/render.mjs scenes kiki-2     # re-render one scene
//   node tools/reels/render.mjs --project <id>    # render a live storyboard from Convex
//
// --project reads a project and its scenes from Convex (npx convex run
// projects:get), speaks each scene's script with Kokoro TTS, captures the shared
// storyboard template (public/reels/storyboard.html, the same page the studio
// previews in the browser) frame by frame, and muxes the MP4 to ./renders/.
import { chromium } from "playwright";
import { spawn, spawnSync, execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "../..");
const BUILD = path.join(HERE, ".build");
const OUT = path.join(ROOT, "public/demo");
const FPS = 60;
const BEAT = 60 / 112.5;
const LEAD = 2 * BEAT;
const TAIL = { 1: 0.9, 2: 0.9, 3: 2.0 };
const SCALE = 1.5;
const VOICES = { convex: "af_bella", kiki: "af_heart" };
const PY = process.env.REELS_PYTHON || "python3";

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
  const shift = (c) => ({ ...c, start: +(c.start + LEAD).toFixed(3), end: +(c.end + LEAD).toFixed(3) });
  const cues = raw.cues.map(shift);
  const wordsFile = path.join(BUILD, `${id}.words.json`);
  const words = fs.existsSync(wordsFile) ? JSON.parse(fs.readFileSync(wordsFile, "utf8")).map(shift) : [];
  const tail = TAIL[id.split("-")[1]] ?? 1;
  const beats = Math.ceil((LEAD + raw.duration + tail) / BEAT);
  const duration = Math.round(beats * BEAT * FPS) / FPS;
  return { cues, words, duration };
}

async function openScene(browser, id) {
  const { cues, words, duration } = timing(id);
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: SCALE });
  page.on("pageerror", (e) => console.error(`[${id}]`, e.message));
  await page.addInitScript(({ cues, words, duration, beat }) => {
    window.__cues = cues;
    window.__words = words;
    window.__duration = duration;
    window.__beat = beat;
  }, { cues, words, duration, beat: BEAT });
  await page.goto("file://" + path.join(HERE, "scenes", `${id}.html`));
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(() => window.__ready);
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
    "-c:v", "libx264", "-preset", "slow", "-crf", "20", "-pix_fmt", "yuv420p", "-profile:v", "high",
    "-tune", "animation", "-g", String(FPS), out,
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

async function exportSfx(browser, id) {
  const { page } = await openScene(browser, id);
  const sfx = await page.evaluate(() => window.__sfx || []);
  await page.close();
  fs.writeFileSync(path.join(BUILD, `${id}.sfx.json`), JSON.stringify(sfx));
}

function music() {
  const reels = {};
  for (const id of Object.keys(seededScenes())) {
    const reel = id.split("-")[0];
    (reels[reel] ||= []).push([id, timing(id).duration]);
  }
  run(PY, [path.join(HERE, "music.py"), JSON.stringify(reels)], { stdio: "inherit" });
}

function premix(id) {
  const { duration } = timing(id);
  const delay = Math.round(LEAD * 1000);
  run("ffmpeg", [
    "-y", "-loglevel", "error", "-i", path.join(BUILD, `${id}.voice.wav`), "-i", path.join(BUILD, `${id}.music.wav`),
    "-filter_complex",
    `[0:a]aresample=48000,highpass=f=80,acompressor=threshold=-20dB:ratio=3:attack=5:release=120,adelay=${delay}|${delay},apad,atrim=0:${duration},pan=stereo|c0=c0|c1=c0,asplit=3[v1][v2][vk];` +
      `[1:a]aresample=48000,atrim=0:${duration}[bed];` +
      `[bed][vk]sidechaincompress=threshold=0.03:ratio=8:attack=10:release=300:makeup=1[duck];` +
      `[v1]volume=1.6[vv];[vv][duck]amix=inputs=2:normalize=0[mix]`,
    "-map", "[mix]", "-ar", "48000", path.join(BUILD, `${id}.premix.wav`),
    "-map", "[v2]", "-ar", "48000", path.join(BUILD, `${id}.vo.wav`),
  ]);
}

function measure(files) {
  const list = path.join(BUILD, "loud.txt");
  fs.writeFileSync(list, files.map((f) => `file '${f}'`).join("\n"));
  const r = spawnSync("ffmpeg", ["-hide_banner", "-f", "concat", "-safe", "0", "-i", list, "-af", "ebur128=framelog=quiet", "-f", "null", "-"]);
  const m = /I:\s+(-?[\d.]+) LUFS[\s\S]*$/.exec(r.stderr.toString());
  return m ? Number(m[1]) : -16;
}

function master(ids) {
  const reels = {};
  for (const id of ids) (reels[id.split("-")[0]] ||= []).push(id);
  for (const group of Object.values(reels)) {
    const lufs = measure(group.map((id) => path.join(BUILD, `${id}.premix.wav`)));
    const gain = (-15 - lufs).toFixed(2);
    for (const id of group) {
      run("ffmpeg", [
        "-y", "-loglevel", "error", "-i", path.join(BUILD, `${id}.premix.wav`),
        "-af", `volume=${gain}dB,alimiter=limit=0.89:attack=3:release=60:level=disabled`,
        "-ar", "48000", path.join(BUILD, `${id}.mix.wav`),
      ]);
      run("ffmpeg", [
        "-y", "-loglevel", "error", "-i", path.join(BUILD, `${id}.vo.wav`),
        "-af", "loudnorm=I=-16:TP=-1.5:LRA=9", "-c:a", "libmp3lame", "-b:a", "96k", "-ac", "1", "-ar", "48000",
        path.join(OUT, `${id}.mp3`),
      ]);
    }
    console.log("master", group.join(","), `${lufs} LUFS -> gain ${gain} dB`);
  }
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
    "-vf", `scale=480:270,tile=4x${Math.ceil(count / 4)}:padding=4:color=white`, "-frames:v", "1", sheet,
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


// Hero montage: hard cuts on the beat grid, pulled from the strongest moments of
// each scene ([scene, seconds into the scene, length in beats]).
const MONTAGE = [
  ["convex-1", 2.2, 2],
  ["kiki-1", 1.2, 2],
  ["convex-1", 2.95, 2],
  ["convex-2", 1.2, 2],
  ["kiki-2", 1.1, 2],
  ["convex-2", 4.4, 2],
  ["kiki-2", 3.85, 2],
  ["convex-1", 4.9, 2],
  ["kiki-2", 4.9, 2],
  ["convex-3", 2.2, 2],
  ["kiki-3", 2.2, 2],
  ["convex-3", 5.4, 2],
];

function montage() {
  const inputs = [];
  const parts = [];
  MONTAGE.forEach(([id, at, beats], i) => {
    const len = Math.round(beats * BEAT * 30) / 30;
    inputs.push("-ss", at.toFixed(3), "-t", len.toFixed(3), "-i", path.join(OUT, `${id}.mp4`));
    parts.push(`[${i}:v]scale=1280:720:flags=lanczos,fps=30,format=yuv420p,trim=duration=${len.toFixed(3)},setpts=PTS-STARTPTS[v${i}]`);
  });
  parts.push(`${MONTAGE.map((_, i) => `[v${i}]`).join("")}concat=n=${MONTAGE.length}:v=1:a=0[out]`);
  const out = path.join(OUT, "hero-montage.mp4");
  run("ffmpeg", [
    "-y", "-loglevel", "error", ...inputs, "-filter_complex", parts.join(";"), "-map", "[out]", "-an",
    "-c:v", "libx264", "-preset", "slow", "-crf", "25", "-pix_fmt", "yuv420p", "-profile:v", "high", "-g", "30",
    "-movflags", "+faststart", out,
  ]);
  run("ffmpeg", ["-y", "-loglevel", "error", "-ss", "0.95", "-i", out, "-frames:v", "1", "-q:v", "3", path.join(OUT, "hero-montage.jpg")]);
  run("ffmpeg", ["-y", "-loglevel", "error", "-ss", "0.95", "-i", out, "-frames:v", "1", "-c:v", "libwebp", "-quality", "80", path.join(OUT, "hero-montage.webp")]);
  console.log("montage", out);
}

async function pool(items, size, fn) {
  const queue = [...items];
  await Promise.all(Array.from({ length: size }, async () => {
    while (queue.length) await fn(queue.shift());
  }));
}


function convexRun(fn, args) {
  const out = run("npx", ["convex", "run", fn, JSON.stringify(args)], { cwd: ROOT });
  return JSON.parse(out.toString());
}

function hostOf(url) {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.replace(/^www\./, "");
    if (host === "github.com") {
      const [owner, repo] = parsed.pathname.split("/").filter(Boolean);
      if (owner && repo) return `github.com/${owner}/${repo}`;
    }
    return host;
  } catch {
    return url;
  }
}

function spokenWords(text) {
  const words = [];
  let cursor = 0;
  const sentences = String(text).match(/[^.!?]+[.!?]*/g) || [];
  sentences.forEach((sentence) => {
    const parts = sentence.trim().split(/\s+/).filter(Boolean);
    parts.forEach((word) => {
      const syll = Math.max(1, (word.toLowerCase().match(/[aeiouy]+/g) || []).length);
      const len = 0.14 + 0.115 * syll + (/[,;:]$/.test(word) ? 0.18 : 0);
      words.push({ text: word, start: cursor, end: cursor + len - 0.03 });
      cursor += len;
    });
    cursor += 0.32;
  });
  return words;
}

/* Spread each sentence's words across the real Kokoro cue timings. */
function wordsFromCues(script, cues) {
  const sentences = (String(script).match(/[^.!?]+[.!?]*/g) || [script]).map((s) => s.trim()).filter(Boolean);
  const words = [];
  sentences.forEach((sentence, i) => {
    const cue = cues[Math.min(i, cues.length - 1)] ?? { start: 0, end: 1 };
    const parts = sentence.split(/\s+/).filter(Boolean);
    const est = spokenWords(sentence);
    const total = est.length ? est[est.length - 1].end + 0.03 : 1;
    const span = Math.max(0.2, cue.end - cue.start);
    parts.forEach((word, k) => {
      const e = est[k] ?? { start: 0, end: total / parts.length };
      words.push({ text: word, start: cue.start + (e.start / total) * span, end: cue.start + (e.end / total) * span });
    });
  });
  return words;
}

async function renderProject(browser, projectId) {
  const data = convexRun("projects:get", { projectId });
  const { project, scenes } = data;
  const ordered = [...scenes].sort((a, b) => a.index - b.index);
  if (ordered.length < 3) throw new Error("This project has no storyboard yet.");
  const ids = ordered.map((_, i) => `project-${projectId.slice(-6)}-${i + 1}`);
  const scripts = {};
  ids.forEach((id, i) => (scripts[id] = { script: ordered[i].voiceoverScript, voice: VOICES.convex }));
  fs.writeFileSync(path.join(BUILD, "scripts.json"), JSON.stringify(scripts, null, 2));
  for (const id of ids) {
    fs.rmSync(path.join(BUILD, `${id}.cues.json`), { force: true });
  }
  run(PY, [path.join(HERE, "tts.py"), ...ids], { stdio: "inherit" });
  const board = {
    name: project.title,
    host: hostOf(project.url),
    colors: project.brandColors ?? [],
    ogImage: project.ogImage ?? "",
    tagline: (ordered[0].visualPrompt.split("\n")[1] ?? "").trim(),
    scenes: ordered.map((scene, i) => {
      const id = ids[i];
      const { duration, cues } = JSON.parse(fs.readFileSync(path.join(BUILD, `${id}.cues.json`), "utf8"));
      const shift = (c) => ({ ...c, start: +(c.start + LEAD).toFixed(3), end: +(c.end + LEAD).toFixed(3) });
      const tail = TAIL[i + 1] ?? 1;
      const beats = Math.ceil((LEAD + duration + tail) / BEAT);
      const sceneDuration = Math.round(beats * BEAT * FPS) / FPS;
      return {
        title: scene.title,
        onScreen: scene.visualPrompt,
        script: scene.voiceoverScript,
        duration: sceneDuration,
        words: wordsFromCues(scene.voiceoverScript, cues).map(shift),
      };
    }),
  };
  const outDir = path.join(ROOT, "renders");
  fs.mkdirSync(outDir, { recursive: true });
  const parts = [];
  for (let i = 0; i < ordered.length; i++) {
    const id = ids[i];
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: SCALE });
    page.on("pageerror", (e) => console.error(`[${id}]`, e.message));
    await page.goto("file://" + path.join(ROOT, "public/reels/storyboard.html"));
    await page.evaluate((i) => {
      window.__only = i;
    }, i);
    const info = await page.evaluate(async (b) => await window.__load(b), board);
    const duration = board.scenes[i].duration;
    const out = path.join(BUILD, `${id}.silent.mp4`);
    const ff = spawn("ffmpeg", [
      "-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", String(FPS), "-c:v", "mjpeg", "-i", "-",
      "-c:v", "libx264", "-preset", "slow", "-crf", "20", "-pix_fmt", "yuv420p", "-profile:v", "high",
      "-tune", "animation", "-g", String(FPS), out,
    ], { stdio: ["pipe", "inherit", "inherit"] });
    const frames = Math.round(duration * FPS);
    for (let f = 0; f < frames; f++) {
      await page.evaluate((t) => window.__seek(t), f / FPS);
      const buf = await page.screenshot({ type: "jpeg", quality: 95 });
      if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once("drain", r));
    }
    ff.stdin.end();
    await new Promise((r, j) => ff.on("close", (c) => (c === 0 ? r() : j(new Error(`ffmpeg ${c}`)))));
    await page.close();
    const delay = Math.round(LEAD * 1000);
    const seg = path.join(BUILD, `${id}.seg.mp4`);
    run("ffmpeg", [
      "-y", "-loglevel", "error", "-i", out, "-i", path.join(BUILD, `${id}.voice.wav`),
      "-filter_complex", `[1:a]aresample=48000,highpass=f=80,adelay=${delay}|${delay},apad,atrim=0:${duration}[a]`,
      "-map", "0:v", "-map", "[a]", "-c:v", "copy", "-c:a", "aac", "-b:a", "160k", "-ac", "2", "-t", String(duration),
      "-movflags", "+faststart", seg,
    ]);
    parts.push(seg);
    console.log(`scene ${i + 1}/${ordered.length}: ${frames} frames, ${duration}s`);
  }
  const list = path.join(BUILD, "project-concat.txt");
  fs.writeFileSync(list, parts.map((f) => `file '${f}'`).join("\n"));
  const final = path.join(outDir, `${project.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}.mp4`);
  run("ffmpeg", ["-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", list, "-c", "copy", "-movflags", "+faststart", final]);
  console.log("wrote", final);
  return final;
}

const argv = process.argv.slice(2);
if (argv[0] === "--project" || argv[0] === "project") {
  const projectId = argv[1];
  if (!projectId) {
    console.error("Usage: node tools/reels/render.mjs --project <projectId>");
    process.exit(1);
  }
  const browser = await chromium.launch({ args: ["--font-render-hinting=none", "--disable-lcd-text"] });
  await renderProject(browser, projectId);
  await browser.close();
  process.exit(0);
}
const [mode = "all", ...only] = process.argv.slice(2);
const scripts = seededScenes();
fs.writeFileSync(path.join(BUILD, "scripts.json"), JSON.stringify(scripts, null, 2));
const all = Object.keys(scripts);
const ids = mode === "frame" ? [only[0]] : only.length ? only : all;
const needTts = ids.filter((id) => !fs.existsSync(path.join(BUILD, `${id}.cues.json`)) || mode === "tts" || mode === "all");
if (needTts.length) {
  run(PY, [path.join(HERE, "tts.py"), ...needTts], { stdio: "inherit" });
  run(PY, [path.join(HERE, "words.py"), ...needTts], { stdio: "inherit" });
}

const browser = await chromium.launch({ args: ["--font-render-hinting=none", "--disable-lcd-text"] });
if (mode === "preview") {
  for (const id of ids) await contactSheet(browser, id, 24);
} else if (mode === "frame") {
  const [id, t] = only;
  const { page } = await openScene(browser, id);
  await page.evaluate((t) => window.__seek(t), Number(t));
  await page.screenshot({ path: path.join(BUILD, `frame-${id}-${t}.jpg`), type: "jpeg", quality: 90 });
  console.log(path.join(BUILD, `frame-${id}-${t}.jpg`));
} else {
  if (mode === "all" || mode === "scenes") {
    await pool(ids, 3, (id) => renderFrames(browser, id));
  }
  if (mode === "all" || mode === "scenes" || mode === "audio") {
    for (const id of all) await exportSfx(browser, id);
    music();
    const ready = all.filter((id) => fs.existsSync(path.join(BUILD, `${id}.silent.mp4`)));
    for (const id of ready) premix(id);
    master(ready);
    for (const id of ready) mux(id);
  }
  if (mode === "all" || mode === "scenes" || mode === "audio" || mode === "stills") {
    fs.mkdirSync(path.join(OUT, "previews"), { recursive: true });
    for (const id of ids) {
      await still(browser, id);
      const { duration } = timing(id);
      preview(id, 0.4, duration);
    }
    captions(all);
  }
  if (mode === "all" || mode === "montage") montage();
}
await browser.close();
