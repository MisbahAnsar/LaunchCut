/* LaunchCut storyboard template. Turns a 3-scene storyboard (name, host, brand
   colors, OG image, on-screen text and voiceover per scene) into beat-cut motion
   graphics that render purely from t, in the same style as tools/reels.
   The studio preview drives window.__seek(t) in the browser; tools/reels/render.mjs
   captures the same page frame by frame with Playwright for the MP4. */
(function () {
  const B = 60 / 112.5;
  const LEAD = 2 * B;
  const TAILS = [0.9, 0.9, 1.8];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const ease = {
    linear: (x) => x,
    out: (x) => 1 - Math.pow(1 - x, 3),
    outQuint: (x) => 1 - Math.pow(1 - x, 5),
    outExpo: (x) => (x === 1 ? 1 : 1 - Math.pow(2, -10 * x)),
    inOut: (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2),
    outBack: (x) => 1 + 2.55 * Math.pow(x - 1, 3) + 1.55 * Math.pow(x - 1, 2),
    spring: (x) => 1 - Math.exp(-6.5 * x) * Math.cos(9 * x),
  };
  const p = (t, a, b, e = "out") => {
    if (a == null) return 0;
    if (b <= a) return t >= a ? 1 : 0;
    return ease[e](clamp((t - a) / (b - a)));
  };
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const css = (el, styles) => {
    if (el) for (const k in styles) el.style[k] = styles[k];
  };
  const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const norm = (w) => w.toLowerCase().replace(/[^a-z0-9]/g, "");
  const seeded = (seed) => () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  const snap = (t) => Math.round(t / B) * B;

  function hexRgb(hex) {
    const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(hex).trim());
    if (!m) return null;
    let h = m[1];
    if (h.length === 3) h = h.split("").map((c) => c + c).join("");
    return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
  }
  function lum(rgb) {
    const [r, g, b] = rgb.map((v) => {
      const c = v / 255;
      return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }
  function sat(rgb) {
    const max = Math.max(...rgb) / 255;
    const min = Math.min(...rgb) / 255;
    return max === 0 ? 0 : (max - min) / max;
  }
  function palette(colors) {
    const list = (colors || []).map((c) => ({ hex: c, rgb: hexRgb(c) })).filter((c) => c.rgb);
    list.forEach((c) => ((c.l = lum(c.rgb)), (c.s = sat(c.rgb))));
    const dark = list.filter((c) => c.l < 0.06).sort((a, b) => a.l - b.l)[0];
    const light = list.filter((c) => c.l > 0.78).sort((a, b) => b.l - a.l)[0];
    const accent = list.filter((c) => c.s > 0.35 && c.l > 0.04 && c.l < 0.7).sort((a, b) => b.s - a.s)[0];
    const accentHex = accent ? accent.hex : "#2f7bf2";
    return {
      dark: dark ? dark.hex : "#0b0c10",
      light: light ? light.hex : "#f6f6f3",
      accent: accentHex,
      accentInk: lum(hexRgb(accentHex)) > 0.4 ? "#0b0c10" : "#ffffff",
    };
  }

  /* Estimated word timings when no recorded voice track is supplied. */
  function estimateWords(script) {
    const out = [];
    const sentences = String(script).match(/[^.!?]+[.!?]*/g) || [];
    let cursor = 0;
    sentences.forEach((sentence, si) => {
      const words = sentence.trim().split(/\s+/).filter(Boolean);
      words.forEach((word) => {
        const syll = Math.max(1, (word.toLowerCase().match(/[aeiouy]+/g) || []).length);
        const len = 0.14 + 0.115 * syll + (/[,;:]$/.test(word) ? 0.18 : 0);
        out.push({ text: word, start: cursor, end: cursor + len - 0.03 });
        cursor += len;
      });
      if (si < sentences.length - 1) cursor += 0.32;
    });
    return { words: out, duration: cursor };
  }

  function sentenceCues(words) {
    const cues = [];
    let current = null;
    for (const w of words) {
      if (!current) current = { start: w.start, end: w.end, text: w.text };
      else {
        current.text += " " + w.text;
        current.end = w.end;
      }
      if (/[.!?]$/.test(w.text)) {
        cues.push(current);
        current = null;
      }
    }
    if (current) cues.push(current);
    return cues;
  }

  function wordAt(words, text, from = 0) {
    const key = norm(text);
    for (let i = from; i < words.length; i++) if (norm(words[i].text) === key) return i;
    return -1;
  }

  /* Time each on-screen word to the matching spoken word, else spread it. */
  function timeLine(words, text, a, b, fromIndex = 0) {
    const parts = text.split(/\s+/).filter(Boolean);
    let cursor = fromIndex;
    let last = a;
    return parts.map((part, i) => {
      const hit = wordAt(words, part, cursor);
      let at;
      if (hit >= 0 && hit - cursor < 6) {
        at = Math.max(last, words[hit].start);
        cursor = hit + 1;
      } else {
        at = Math.max(last, a + ((b - a) * i) / Math.max(1, parts.length));
      }
      last = at;
      return at;
    });
  }

  function kineticHtml(text, serifLast = true) {
    const parts = text.split(/\s+/).filter(Boolean);
    return parts.map((w, i) => `<span class="w"><span class="${serifLast && i === parts.length - 1 && parts.length > 1 ? "serif" : ""}">${esc(w)}</span></span>`).join(" ");
  }
  function kinetic(el, t, times, dur = 0.5) {
    $$(".w > span", el).forEach((w, i) => {
      const k = p(t, times[i], (times[i] ?? 0) + dur, "outQuint");
      css(w, { transform: `translate3d(0, ${(1 - k) * 110}%, 0) rotate(${(1 - k) * 4}deg)`, opacity: Math.min(1, k * 1.6) });
    });
  }

  function fit(el, maxW, maxH, start = 150, min = 36) {
    let size = start;
    el.style.fontSize = size + "px";
    while (size > min && (el.scrollWidth > maxW + 1 || el.scrollHeight > maxH + 1)) {
      size -= 4;
      el.style.fontSize = size + "px";
    }
    return size;
  }

  function show(el, t, at, dur = 0.32, dist = 40, axis = "y") {
    const k = p(t, at, at + dur, "outExpo");
    const off = (1 - k) * dist;
    css(el, { opacity: at == null ? 0 : Math.min(1, k * 2), transform: axis === "y" ? `translate3d(0, ${off}px, 0)` : `translate3d(${off}px, 0, 0)` });
  }
  function pop(el, t, at, dur = 0.45, from = 0.6) {
    const k = p(t, at, at + dur, "outBack");
    css(el, { opacity: at == null ? 0 : p(t, at, at + 0.08, "linear"), transform: `scale(${from + (1 - from) * k})` });
  }
  function punch(t, times, amp = 0.05, dur = 0.42) {
    let s = 0;
    for (const at of times) {
      const k = (t - at) / dur;
      if (k >= 0 && k < 1) s += amp * Math.pow(1 - k, 3);
    }
    return s;
  }
  function flash(t, times, dur = 0.12) {
    let o = 0;
    for (const at of times) {
      const k = (t - at) / dur;
      if (k >= 0 && k < 1) o = Math.max(o, 1 - k);
    }
    return o;
  }
  function coords(el, t, seed) {
    const rnd = seeded(seed + Math.floor(t * 24));
    el.textContent = `x: ${Math.floor(200 + rnd() * 1300)}  y: ${Math.floor(40 + rnd() * 900)}`;
  }
  function shots(t, defs) {
    for (const d of defs) {
      const on = t >= d.a && t < d.b;
      d.el.style.display = on ? "block" : "none";
      if (on && d.fn) d.fn(t - d.a);
    }
  }

  function dotMatrix(canvas, text, color) {
    const w = 1280;
    const h = 720;
    const s = 1.5;
    canvas.width = w * s;
    canvas.height = h * s;
    canvas.style.width = w + "px";
    canvas.style.height = h + "px";
    const ctx = canvas.getContext("2d");
    ctx.setTransform(s, 0, 0, s, 0, 0);
    const off = document.createElement("canvas");
    off.width = w;
    off.height = h;
    const o = off.getContext("2d");
    let size = 300;
    o.font = `800 ${size}px Inter`;
    const width = o.measureText(text).width;
    size = Math.max(90, Math.min(300, (size * 1080) / Math.max(1, width)));
    const cell = Math.max(9, Math.round(size / 19));
    o.font = `800 ${size}px Inter`;
    o.fillStyle = "#fff";
    o.textAlign = "center";
    o.textBaseline = "middle";
    o.fillText(text, w / 2, h / 2);
    const data = o.getImageData(0, 0, w, h).data;
    const rnd = seeded(7);
    const dots = [];
    for (let y = 0; y < h; y += cell)
      for (let x = 0; x < w; x += cell) {
        const cx = Math.min(w - 1, Math.floor(x + cell / 2));
        const cy = Math.min(h - 1, Math.floor(y + cell / 2));
        if (data[(cy * w + cx) * 4 + 3] > 120) dots.push({ x, y, d: rnd(), dx: (rnd() - 0.5) * 900, dy: (rnd() - 0.5) * 600 });
      }
    return (k) => {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = color;
      const dot = cell * 0.74;
      for (const d of dots) {
        const local = clamp((k - d.d * 0.55) / 0.45);
        if (local <= 0) continue;
        const e = 1 - Math.pow(1 - local, 4);
        ctx.globalAlpha = Math.min(1, local * 3);
        ctx.beginPath();
        ctx.roundRect(d.x + d.dx * (1 - e) + (cell - dot) / 2, d.y + d.dy * (1 - e) + (cell - dot) / 2, dot, dot, dot * 0.22);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    };
  }

  function lines(text) {
    return String(text || "").split(/\n+/).map((l) => l.trim()).filter(Boolean);
  }

  function buildScene(index, scene, board, timing) {
    const root = document.createElement("div");
    root.className = "scene";
    const words = timing.words;
    const D = timing.duration;
    const screen = lines(scene.onScreen);
    const host = board.host;
    const name = board.name;
    const speechEnd = words.length ? words[words.length - 1].end : LEAD + 1;
    let seek;
    let sfx = [];
    let poster = D * 0.6;

    if (index === 0) {
      const headline = screen[1] || screen[0] || name;
      root.innerHTML = `
        <div class="shot bg-dark"><div class="center" style="flex-direction:column;gap:46px"><div class="keys"><div class="keycap">⌘</div><div class="keycap hot">V</div></div><div class="urlpill"><span class="dot"></span><span class="typed"></span><span class="caret"></span></div></div></div>
        <div class="shot bg-light dots"><canvas class="full matrix"></canvas><span class="chip">01 · ${esc(host)}</span><div class="tag t1"></div><div class="tag t2"></div><div class="track tr"></div></div>
        <div class="shot bg-accent"><div class="center" style="padding:0 90px;justify-content:flex-start"><div class="head big">${kineticHtml(headline)}</div></div></div>`;
      const [a, b, c] = $$(".shot", root);
      const keys = $$(".keycap", a);
      const typed = $(".typed", a);
      const draw = dotMatrix($(".matrix", b), name, getComputedStyle(document.documentElement).getPropertyValue("--dark").trim() || "#0b0c10");
      const head = $(".head", c);
      root.style.display = "block";
      fit(head, 1100, 560, 150, 44);
      root.style.display = "";
      const nameIdx = Math.max(0, wordAt(words, name.split(/\s+/)[0]));
      const tagStart = words[nameIdx + 1] ? words[nameIdx + 1].start : LEAD + 1.2;
      const cut1 = 2 * B;
      const cut2 = Math.min(D - 2 * B, Math.max(4 * B, snap(tagStart)));
      const headTimes = timeLine(words, headline, cut2, Math.max(cut2 + 0.6, speechEnd), nameIdx + 1).map((at, i) => Math.max(at, cut2 + i * 0.06));
      const press = (t, at) => {
        const d = t - at;
        return d < 0 ? 0 : d < 0.06 ? d / 0.06 : Math.max(0, 1 - (d - 0.06) / 0.18);
      };
      const cuts = [cut1, cut2];
      sfx = [{ t: 0, type: "hit", gain: 0.6 }, { t: 0.55, type: "tick" }, { t: 0.8, type: "tick" }, { t: cut1, type: "whoosh" }, { t: cut2, type: "swish" }, { t: headTimes[headTimes.length - 1], type: "pop" }];
      poster = Math.min(D - 0.1, (headTimes[headTimes.length - 1] || cut2) + 0.6);
      seek = (t) => {
        css($("#cam"), { transform: `scale(${1 + punch(t, cuts, 0.05)})` });
        css($("#flash"), { opacity: flash(t, [cut2], 0.1) * 0.6 });
        shots(t, [
          { el: a, a: 0, b: cut1, fn: () => {
            pop(keys[0], t, 0.02, 0.3); pop(keys[1], t, 0.14, 0.3);
            keys[0].style.transform += ` translateY(${press(t, 0.55) * 10}px)`;
            keys[1].style.transform += ` translateY(${press(t, 0.8) * 10}px)`;
            typed.textContent = host.slice(0, Math.max(0, Math.floor((t - 0.5) * 34)));
          } },
          { el: b, a: cut1, b: cut2, fn: (l) => {
            draw(p(l, 0, 0.55, "linear"));
            css($(".matrix", b), { transform: `scale(${1 + l * 0.04})` });
            css($(".t1", b), { left: "120px", top: "170px", opacity: p(l, 0.15, 0.25, "linear") * 0.75 }); coords($(".t1", b), t, 2);
            css($(".t2", b), { left: "1010px", top: "540px", opacity: p(l, 0.25, 0.35, "linear") * 0.75 }); coords($(".t2", b), t, 5);
            const k = p(l, 0.35, 0.7, "outExpo");
            css($(".tr", b), { left: 640 - 520 * k + "px", top: 360 - 150 * k + "px", width: 1040 * k + "px", height: 300 * k + "px", opacity: k });
          } },
          { el: c, a: cut2, b: D + 1, fn: (l) => {
            kinetic(head, t, headTimes);
            css(head, { transform: `scale(${1 + l * 0.015})` });
          } },
        ]);
      };
    } else if (index === 1) {
      const intro = (String(scene.script).match(/^[^.!?]+[.!?]/) || [""])[0].trim();
      const showIntro = screen.length > 1 && intro.split(/\s+/).length <= 6;
      const img = board.ogImage ? `<img src="${esc(board.ogImage)}" alt="" crossorigin="anonymous" referrerpolicy="no-referrer">` : "";
      const mock = `<div class="mock"><h3>${esc(name)}</h3><p>${esc(board.tagline || host)}</p><span class="btn">Get started</span></div>`;
      const rows = screen.slice(0, 3);
      root.innerHTML = `
        <div class="shot bg-light dots persp"><div class="abs big intro" style="left:64px;top:52px;font-size:64px;right:64px">${showIntro ? kineticHtml(intro, false) : ""}</div>
          <div class="card"><div class="bar"><i></i><i></i><i></i><div class="url">${esc(host)}</div></div><div class="body">${img || mock}</div></div>
          <div class="track tr"></div><div class="tag t1" style="color:var(--accent);opacity:1"></div></div>
        <div class="shot bg-dark">${rows.length > 1 ? `<div class="rows">${rows.map((r, i) => `<div class="row"><span class="n">0${i + 1}</span><span class="t">${esc(r)}</span></div>`).join("")}</div>` : `<div class="center" style="padding:0 90px;justify-content:flex-start"><div class="single big">${kineticHtml(rows[0] || host)}</div></div>`}</div>`;
      const [a, b] = $$(".shot", root);
      const card = $(".card", a);
      const image = $("img", a);
      if (image) image.addEventListener("error", () => { image.parentElement.innerHTML = mock; });
      const introEl = $(".intro", a);
      const cut1 = Math.min(D - 2 * B, Math.max(3 * B, snap(showIntro ? (words[intro.split(/\s+/).length] || { start: 3 * B }).start : 4 * B)));
      const introTimes = timeLine(words, intro, LEAD - 0.1, cut1, 0);
      root.style.display = "block";
      const rowEls = $$(".row", b);
      rowEls.forEach((row) => fit($(".t", row), 940, rows.length === 3 ? 120 : 170, rows.length === 3 ? 84 : 110, 30));
      const single = $(".single", b);
      if (single) fit(single, 1100, 560, 140, 44);
      root.style.display = "";
      let from = 0;
      const rowTimes = rows.map((r, i) => {
        const first = r.split(/\s+/)[0];
        const hit = wordAt(words, first, from);
        if (hit >= 0) {
          from = hit + 1;
          return Math.max(cut1 + i * 0.12, words[hit].start);
        }
        return cut1 + 0.15 + i * ((Math.max(cut1 + 1, speechEnd) - cut1) / Math.max(1, rows.length));
      });
      const singleTimes = single ? timeLine(words, rows[0] || host, cut1, Math.max(cut1 + 0.6, speechEnd), 0).map((at, i) => Math.max(at, cut1 + i * 0.06)) : [];
      sfx = [{ t: 0, type: "hit", gain: 0.5 }, { t: LEAD - 0.1, type: "whoosh" }, { t: cut1, type: "glitch", gain: 0.6 }, ...rowTimes.map((at) => ({ t: at, type: "pop" }))];
      poster = Math.min(D - 0.1, (rowTimes[rowTimes.length - 1] || cut1) + 0.5);
      seek = (t) => {
        css($("#cam"), { transform: `scale(${1 + punch(t, [cut1], 0.05) + punch(t, rowTimes, 0.02)})` });
        css($("#flash"), { opacity: 0 });
        shots(t, [
          { el: a, a: 0, b: cut1, fn: (l) => {
            if (showIntro) kinetic(introEl, t, introTimes);
            const k = p(l, 0.05, 0.7, "spring");
            css(card, { transform: `translateY(${(1 - k) * -560 + 40}px) rotateX(${(1 - k) * 28 + 12}deg) rotateZ(${(1 - k) * -7 - 2.5}deg) scale(${0.92 + l * 0.02})` });
            const r = card.getBoundingClientRect();
            const tk = p(l, 0.7, 1.0, "outExpo");
            css($(".tr", a), { left: r.left + 40 + "px", top: r.top + 70 + "px", width: (r.width - 80) * tk + "px", height: (r.height - 120) * tk + "px", opacity: tk });
            css($(".t1", a), { left: r.right - 170 + "px", top: Math.min(690, r.bottom + 10) + "px", opacity: tk });
            coords($(".t1", a), t, 3);
          } },
          { el: b, a: cut1, b: D + 1, fn: (l) => {
            rowEls.forEach((row, i) => show(row, t, rowTimes[i], 0.35, 50, "x"));
            if (single) kinetic(single, t, singleTimes);
            if (rowEls.length) css($(".rows", b), { transform: `translateY(-50%) scale(${1 + l * 0.012})` });
            else css(single, { transform: `scale(${1 + l * 0.015})` });
          } },
        ]);
      };
    } else {
      const first = (screen[0] || `Try ${name}.`).split(/\s+/)[0];
      const rest = (screen[0] || `Try ${name}.`).split(/\s+/).slice(1).join(" ") || name;
      const url = screen[1] || host;
      root.innerHTML = `
        <div class="shot" style="background:#fff;color:#07080c"><div class="center big w1" style="font-size:190px">${esc(first)}</div></div>
        <div class="shot bg-dark"><div class="full dots" style="opacity:.5"></div><div class="glow"></div>
          <div class="center"><div class="end"><div class="endw"><div class="mark">${esc((name.match(/[A-Za-z0-9]/) || ["L"])[0].toUpperCase())}</div><div class="big name" style="font-size:118px;white-space:nowrap">${esc(rest)}</div></div><div class="urlpill"><span class="dot"></span>${esc(url)}</div></div></div></div>`;
      const [a, b] = $$(".shot", root);
      root.style.display = "block";
      const w1 = $(".w1", a);
      fit(w1, 1140, 600, 190, 60);
      const nameEl = $(".name", b);
      fit(nameEl, 900, 200, 118, 40);
      root.style.display = "";
      const nameIdx = wordAt(words, name.split(/\s+/)[0]);
      const tryIdx = wordAt(words, "try");
      const cut1 = Math.min(D - 2 * B, Math.max(2 * B, snap(tryIdx >= 0 ? words[tryIdx].start + 0.3 : 3 * B)));
      const nameAt = Math.max(cut1 + 0.1, nameIdx >= 0 && words[nameIdx].start >= cut1 ? words[nameIdx].start : cut1 + 0.15);
      const urlAt = Math.max(nameAt + 0.5, speechEnd - 0.9);
      sfx = [{ t: 0, type: "hit" }, { t: cut1, type: "hit" }, { t: nameAt, type: "ding", gain: 0.9 }];
      poster = Math.min(D - 0.1, urlAt + 0.6);
      seek = (t) => {
        css($("#cam"), { transform: `scale(${1 + punch(t, [0.02, cut1], 0.05)})` });
        css($("#flash"), { opacity: flash(t, [cut1], 0.1) * 0.7 });
        shots(t, [
          { el: a, a: 0, b: cut1, fn: (l) => css(w1, { transform: `scale(${1.04 - l * 0.03})` }) },
          { el: b, a: cut1, b: D + 1, fn: (l) => {
            pop($(".mark", b), t, cut1, 0.45, 0.4);
            show(nameEl, t, nameAt, 0.3, 50, "x");
            show($(".urlpill", b), t, urlAt, 0.4, 20);
            css($(".end", b), { transform: `scale(${1 + l * 0.03})` });
            css($(".dots", b), { backgroundPosition: `0 ${-l * 30}px` });
          } },
        ]);
      };
    }
    return { root, seek, sfx, poster };
  }

  let built = [];
  let timeline = [];

  function timings(board) {
    return board.scenes.map((scene, i) => {
      if (Array.isArray(scene.words) && scene.words.length && scene.duration) {
        return { words: scene.words, duration: scene.duration };
      }
      const est = estimateWords(scene.script || "");
      const words = est.words.map((w) => ({ ...w, start: +(w.start + LEAD).toFixed(3), end: +(w.end + LEAD).toFixed(3) }));
      const beats = Math.ceil((LEAD + est.duration + TAILS[i]) / B);
      return { words, duration: +(Math.max(5, beats) * B).toFixed(4) };
    });
  }

  async function load(board) {
    const pal = palette(board.colors);
    const rootStyle = document.documentElement.style;
    rootStyle.setProperty("--dark", pal.dark);
    rootStyle.setProperty("--light", pal.light);
    rootStyle.setProperty("--accent", pal.accent);
    rootStyle.setProperty("--accent-ink", pal.accentInk);
    await Promise.all([
      document.fonts.load('800 100px "Inter"'),
      document.fonts.load('500 20px "JetBrains Mono"'),
      document.fonts.load('italic 100px "Instrument Serif"'),
    ]).catch(() => undefined);
    const cam = $("#cam");
    cam.innerHTML = "";
    const tl = timings(board);
    let start = 0;
    built = board.scenes.slice(0, 3).map((scene, i) => {
      const scenePart = buildScene(i, scene, board, tl[i]);
      cam.appendChild(scenePart.root);
      const entry = { ...scenePart, start, duration: tl[i].duration, words: tl[i].words };
      start += tl[i].duration;
      return entry;
    });
    timeline = built.map((s) => ({ start: s.start, duration: s.duration }));
    const images = $$("img", cam).map((img) => (img.complete ? null : new Promise((r) => { img.addEventListener("load", r, { once: true }); img.addEventListener("error", r, { once: true }); })));
    await Promise.race([Promise.all(images), new Promise((r) => setTimeout(r, 4000))]);
    const only = window.__only;
    const info = {
      duration: only != null ? built[only].duration : start,
      scenes: timeline,
      cues: built.flatMap((s, i) => sentenceCues(s.words).map((c) => ({ scene: i, start: +(c.start + s.start).toFixed(3), end: +(c.end + s.start).toFixed(3), text: c.text }))),
      speech: built.map((s) => (s.words.length ? s.words[0].start : LEAD)),
    };
    window.__duration = info.duration;
    window.__timeline = timeline;
    window.__cues = info.cues;
    if (only != null) {
      window.__sfx = built[only].sfx.filter((e) => e.t != null && e.t >= 0).map((e) => ({ ...e, t: +e.t.toFixed(3) }));
      window.__poster = built[only].poster;
    }
    seek(0);
    return info;
  }

  function seek(t) {
    if (!built.length) return;
    const only = window.__only;
    let index = only != null ? only : built.findIndex((s) => t >= s.start && t < s.start + s.duration);
    if (index < 0) index = t <= 0 ? 0 : built.length - 1;
    const local = only != null ? t : Math.min(t - built[index].start, built[index].duration - 0.001);
    built.forEach((s, i) => (s.root.style.display = i === index ? "block" : "none"));
    built[index].seek(local);
  }

  window.__load = load;
  window.__seek = seek;
  if (window.__board) window.__ready = load(window.__board);
})();
