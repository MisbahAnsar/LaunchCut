// Headless Chromium checks for the LaunchCut landing page and studio player.
//   node tools/verify/site.mjs http://localhost:3000 ~/review/local
import { chromium } from "playwright";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const BASE = process.argv[2] ?? "http://localhost:3000";
const OUT = process.argv[3] ?? path.join(process.env.HOME, "review");
fs.mkdirSync(OUT, { recursive: true });
const results = {};
const log = (k, v) => {
  results[k] = v;
  console.log(k, JSON.stringify(v));
};

const browser = await chromium.launch({ args: ["--autoplay-policy=no-user-gesture-required"] });

async function heroCheck(page, tag) {
  const hero = page.locator('video[src*="hero-montage"]');
  await hero.waitFor();
  await page.waitForTimeout(2500);
  const a = await hero.evaluate((v) => ({ t: v.currentTime, paused: v.paused, ready: v.readyState, w: v.videoWidth, muted: v.muted }));
  await page.waitForTimeout(1500);
  const b = await hero.evaluate((v) => {
    const c = document.createElement("canvas");
    c.width = 64;
    c.height = 36;
    const g = c.getContext("2d");
    g.drawImage(v, 0, 0, 64, 36);
    const d = g.getImageData(0, 0, 64, 36).data;
    let sum = 0;
    for (let i = 0; i < d.length; i += 4) sum += 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];
    return { t: v.currentTime, paused: v.paused, luma: Math.round(sum / (d.length / 4)) };
  });
  log(`${tag}.hero`, { t0: +a.t.toFixed(2), t1: +b.t.toFixed(2), advancing: b.t > a.t || b.t < a.t - 5, paused: b.paused, readyState: a.ready, videoWidth: a.w, muted: a.muted, meanLuma: b.luma });
}

async function navCheck(page, tag) {
  const shell = page.locator(".nav-shell");
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await page.waitForTimeout(900);
  const vw = page.viewportSize().width;
  const top = await shell.evaluate((el) => ({ width: el.getBoundingClientRect().width, scrolled: el.dataset.scrolled }));
  await page.screenshot({ path: path.join(OUT, `${tag}-nav-top.png`), clip: { x: 0, y: 0, width: vw, height: 120 } });
  const samples = await shell.evaluate(
    (el) =>
      new Promise((done) => {
        const out = [];
        const t0 = performance.now();
        window.scrollTo({ top: 600, behavior: "instant" });
        const step = () => {
          const t = performance.now() - t0;
          out.push([Math.round(t), Math.round(el.getBoundingClientRect().width)]);
          if (t < 900) requestAnimationFrame(step);
          else done(out);
        };
        requestAnimationFrame(step);
      }),
  );
  await page.waitForTimeout(300);
  const scrolled = await shell.evaluate((el) => ({ width: el.getBoundingClientRect().width, scrolled: el.dataset.scrolled }));
  await page.screenshot({ path: path.join(OUT, `${tag}-nav-scrolled.png`), clip: { x: 0, y: 0, width: vw, height: 120 } });
  const anchor = await page.evaluate(async () => {
    document.querySelector('a[href="/#faq"]')?.click();
    await new Promise((r) => setTimeout(r, 1500));
    const target = document.getElementById("faq").getBoundingClientRect().top;
    const bar = document.querySelector(".nav-glass").getBoundingClientRect().bottom;
    return { faqTop: Math.round(target), navBottom: Math.round(bar), clear: target >= bar };
  });
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await page.waitForTimeout(600);
  log(`${tag}.nav`, { top, scrolled, mid: samples.filter((_, i) => i % 6 === 0), anchor });
}

async function stripCheck(page, tag) {
  await page.locator('section[aria-label="Sample reel scenes"]').scrollIntoViewIfNeeded();
  await page.waitForTimeout(2500);
  const s = await page.evaluate(() => {
    const vids = [...document.querySelectorAll('section[aria-label="Sample reel scenes"] video')];
    const visible = vids.filter((v) => {
      const r = v.getBoundingClientRect();
      return r.right > 0 && r.left < innerWidth && r.bottom > 0 && r.top < innerHeight;
    });
    return { total: vids.length, visible: visible.length, playing: visible.filter((v) => !v.paused && v.currentTime > 0).length, ready: visible.filter((v) => v.readyState >= 2).length };
  });
  log(`${tag}.strip`, s);
}

async function marqueeCheck(page, tag) {
  const wrap = page.locator('section[aria-label="Sample reel scenes"]');
  const track = wrap.locator(".animate-marquee");
  await wrap.scrollIntoViewIfNeeded();
  await page.mouse.move(2, 2);
  const x = () => track.evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).m41);
  const anim = await track.evaluate((el) => {
    const cs = getComputedStyle(el);
    return { name: cs.animationName, duration: cs.animationDuration, timing: cs.animationTimingFunction, iteration: cs.animationIterationCount };
  });
  const m0 = await x();
  await page.waitForTimeout(1000);
  const m1 = await x();
  const wb = await wrap.boundingBox();
  const px = wb.x + wb.width * 0.5;
  const py = wb.y + wb.height * 0.5;
  await page.mouse.move(px, py);
  await page.waitForTimeout(400);
  const h0 = await x();
  await page.waitForTimeout(1000);
  const h1 = await x();
  const playState = await track.evaluate((el) => getComputedStyle(el).animationPlayState);
  await page.mouse.move(2, 2);
  await page.waitForTimeout(800);
  const r0 = await x();
  await page.waitForTimeout(600);
  const r1 = await x();
  const cardStyle = await wrap.locator("button").first().evaluate((el) => {
    const cs = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    return { radius: cs.borderTopLeftRadius, width: Math.round(r.width), height: Math.round(r.height), shadow: cs.boxShadow };
  });
  const mask = await wrap.evaluate((el) => getComputedStyle(el).maskImage || getComputedStyle(el).webkitMaskImage);
  await page.mouse.move(px, py);
  await page.waitForTimeout(400);
  const targetLabel = await page.evaluate(([x, y]) => document.elementFromPoint(x, y)?.closest("button")?.getAttribute("aria-label") ?? null, [px, py]);
  const brand = targetLabel?.includes("HeyKiki") ? "HeyKiki" : "Convex";
  await page.mouse.click(px, py);
  await page.waitForTimeout(1800);
  const opened = await page.evaluate(() => {
    const studio = document.getElementById("studio").getBoundingClientRect();
    const sel = [...document.querySelectorAll('[aria-label="Projects"] [role="tab"]')].find((t) => t.getAttribute("aria-selected") === "true");
    const player = document.querySelector("[data-reel-playing]")?.getBoundingClientRect();
    return { selectedTab: sel?.textContent?.trim() ?? null, studioTop: Math.round(studio.top), playerTop: player ? Math.round(player.top) : null, studioInView: studio.top < innerHeight && studio.bottom > 0 };
  });
  log(`${tag}.marquee`, {
    anim,
    movingPxPerSec: +(m0 - m1).toFixed(1),
    hoverPaused: Math.abs(h1 - h0) < 0.5,
    playStateOnHover: playState,
    resumedAfterHover: Math.abs(r1 - r0) > 1,
    card: cardStyle,
    edgeFade: mask,
    clicked: targetLabel,
    opened: { ...opened, expected: brand, ok: opened.selectedTab === brand && opened.studioInView },
  });
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await page.waitForTimeout(500);
}

async function sectionShots(page, tag) {
  const vw = page.viewportSize().width;
  const shoot = async (from, to, file) => {
    await from.scrollIntoViewIfNeeded();
    await to.scrollIntoViewIfNeeded();
    await from.scrollIntoViewIfNeeded();
    await page.waitForTimeout(1600);
    const y = await page.evaluate(() => scrollY);
    const a = await from.boundingBox();
    const b = await to.boundingBox();
    const top = a.y + y;
    const bottom = b.y + b.height + y;
    await page.screenshot({ path: path.join(OUT, file), type: "jpeg", quality: 80, fullPage: true, clip: { x: 0, y: top, width: vw, height: bottom - top } });
  };
  const section = (text) => page.locator("main > section").filter({ hasText: text }).first();
  await page.addStyleTag({ content: "header.sticky{visibility:hidden!important}" });
  await shoot(page.locator("#how"), page.locator("#how"), `${tag}-how-it-works.jpg`);
  await shoot(section("Everything a launch reel needs"), page.locator("#stack"), `${tag}-features-stack.jpg`);
  await shoot(page.locator("#faq"), section("Ready to make your"), `${tag}-faq-cta.jpg`);
  await shoot(page.locator("#studio"), page.locator("#studio"), `${tag}-studio-section.jpg`);
  await page.addStyleTag({ content: "header.sticky{visibility:visible!important}" });
}

async function fullPage(page, file) {
  const h = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < h; y += 500) {
    await page.evaluate((y) => window.scrollTo(0, y), y);
    await page.waitForTimeout(120);
  }
  await page.waitForTimeout(800);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(600);
  await page.screenshot({ path: path.join(OUT, file), fullPage: true, type: "jpeg", quality: 72 });
}

async function reelCheck(page, tag, brand, shot) {
  await page.locator("#studio").scrollIntoViewIfNeeded();
  await page.getByRole("tab", { name: brand, exact: true }).last().click();
  await page.waitForTimeout(1200);
  const player = page.locator("[data-reel-playing]");
  await player.scrollIntoViewIfNeeded();
  await page.getByRole("button", { name: "Play the reel" }).click();
  await page.waitForTimeout(3000);
  const active = () =>
    page.evaluate(() => {
      const root = document.querySelector("[data-reel-playing]");
      const vids = [...root.querySelectorAll("video")];
      const v = vids.find((x) => x.classList.contains("opacity-100"));
      return { src: v.currentSrc.split("/").pop(), t: +v.currentTime.toFixed(2), paused: v.paused, muted: v.muted, duration: +v.duration.toFixed(2), audioBytes: v.webkitAudioDecodedByteCount ?? null, scene: root.dataset.reelScene, playing: root.dataset.reelPlaying, caption: root.querySelector("p[aria-live]")?.textContent ?? null };
    });
  const playing = await active();
  await page.screenshot({ path: path.join(OUT, shot), type: "jpeg", quality: 80 });
  await page.getByRole("button", { name: "Pause", exact: true }).click();
  await page.waitForTimeout(600);
  const paused1 = await active();
  await page.waitForTimeout(800);
  const paused2 = await active();
  const bar = await page.getByRole("slider", { name: "Seek the reel" }).boundingBox();
  await page.mouse.click(bar.x + bar.width * 0.5, bar.y + bar.height / 2);
  await page.waitForTimeout(900);
  const seeked = await active();
  await page.getByRole("button", { name: "Play", exact: true }).click();
  await page.waitForTimeout(1500);
  const resumed = await active();
  await page.getByRole("button", { name: "Pause", exact: true }).click();
  log(`${tag}.reel.${brand}`, { playing, pausedHolds: paused1.t === paused2.t && paused2.paused, seeked, resumed, resumedAdvanced: resumed.t > seeked.t && !resumed.paused });
}

for (const [w, h, tag] of [[1440, 900, "desktop"], [390, 844, "mobile"]]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: tag === "mobile" ? 2 : 1 });
  const page = await ctx.newPage();
  const errors = [];
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(BASE, { waitUntil: "load" });
  await page.waitForTimeout(1000);
  await page.screenshot({ path: path.join(OUT, `${tag}-fold.jpg`), type: "jpeg", quality: 80 });
  await navCheck(page, tag);
  await heroCheck(page, tag);
  if (tag === "desktop") {
    const hero = page.locator('video[src*="hero-montage"]');
    const dir = path.join(OUT, "strip");
    fs.rmSync(dir, { recursive: true, force: true });
    fs.mkdirSync(dir);
    for (let i = 0; i < 8; i++) {
      await hero.screenshot({ path: path.join(dir, `${i}.jpg`), type: "jpeg", quality: 80 });
      await page.waitForTimeout(375);
    }
    execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-framerate", "1", "-i", path.join(dir, "%d.jpg"), "-vf", "scale=480:-1,tile=4x2:padding=6:color=white", "-frames:v", "1", path.join(OUT, "hero-frame-strip.jpg")]);
  }
  await stripCheck(page, tag);
  await marqueeCheck(page, tag);
  await fullPage(page, `${tag}-full.jpg`);
  await sectionShots(page, tag);
  await reelCheck(page, tag, "Convex", `${tag}-studio-convex.jpg`);
  await reelCheck(page, tag, "HeyKiki", `${tag}-studio-heykiki.jpg`);
  log(`${tag}.consoleErrors`, errors.slice(0, 5));
  await ctx.close();
}
fs.writeFileSync(path.join(OUT, "results.json"), JSON.stringify(results, null, 2));
await browser.close();
