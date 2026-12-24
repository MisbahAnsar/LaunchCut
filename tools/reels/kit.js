/* Motion kit for the beat-cut reel style: hard cuts on a 112.5 BPM grid, a
   persistent centre anchor, word-synced kinetic type, dot-matrix and ASCII
   textures, 3D tilted UI cards with coordinate tags, and exported sound cues.
   Everything renders purely from t so frames are deterministic. */
(function () {
  const { p, clamp, lerp, css } = window.R;
  const B = window.__beat || 60 / 112.5;
  const words = () => window.__words || [];
  const ready = [];

  const seeded = (seed) => () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  function w(text, n = 0) {
    const key = text.toLowerCase().replace(/[^a-z0-9]/g, "");
    let seen = 0;
    for (const word of words()) {
      if (word.text.toLowerCase().replace(/[^a-z0-9]/g, "") === key) {
        if (seen === n) return word.start;
        seen++;
      }
    }
    return null;
  }

  function shots(t, defs) {
    let current = null;
    for (const d of defs) {
      const on = t >= d.a && t < d.b;
      d.el.style.display = on ? "block" : "none";
      if (on) current = d;
    }
    if (current && current.fn) current.fn(t - current.a, t, current);
    return current;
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

  function show(el, t, at, dur = 0.32, dist = 40, axis = "y") {
    const k = p(t, at, at + dur, "outExpo");
    const off = (1 - k) * dist;
    css(el, { opacity: at == null ? 0 : Math.min(1, k * 2), transform: axis === "y" ? `translate3d(0, ${off}px, 0)` : `translate3d(${off}px, 0, 0)` });
    return k;
  }

  function pop(el, t, at, dur = 0.45, from = 0.6) {
    const k = at == null ? 0 : p(t, at, at + dur, "outBack");
    css(el, { opacity: at == null ? 0 : p(t, at, at + 0.08), transform: `scale(${from + (1 - from) * k})` });
    return k;
  }

  function type(el, text, t, at, cps = 22) {
    const n = at == null ? 0 : Math.floor(Math.max(0, t - at) * cps);
    el.textContent = text.slice(0, n);
    return n >= text.length;
  }

  function hidpi(canvas, w, h) {
    const s = 1.5;
    canvas.width = Math.round(w * s);
    canvas.height = Math.round(h * s);
    canvas.style.width = w + "px";
    canvas.style.height = h + "px";
    const ctx = canvas.getContext("2d");
    ctx.setTransform(s, 0, 0, s, 0, 0);
    return ctx;
  }

  /* Dot-matrix text: rasterise text on a coarse grid, then draw each lit cell
     as a square dot that flies in from a seeded offset. */
  function dotMatrix(canvas, { text, w = 1280, h = 720, cell = 16, font = "800 360px Inter", color = "#fff", seed = 3, dot = 0.72, round = 0.2 }) {
    const ctx = hidpi(canvas, w, h);
    const cols = Math.ceil(w / cell);
    const rows = Math.ceil(h / cell);
    const off = document.createElement("canvas");
    off.width = w;
    off.height = h;
    const o = off.getContext("2d");
    o.fillStyle = "#fff";
    o.font = font;
    o.textAlign = "center";
    o.textBaseline = "middle";
    text.split("\n").forEach((line, i, all) => o.fillText(line, w / 2, h / 2 + (i - (all.length - 1) / 2) * parseInt(font.match(/(\d+)px/)[1]) * 0.95));
    const data = o.getImageData(0, 0, w, h).data;
    const rnd = seeded(seed);
    const dots = [];
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < cols; c++) {
        const x = Math.min(w - 1, Math.floor(c * cell + cell / 2));
        const y = Math.min(h - 1, Math.floor(r * cell + cell / 2));
        if (data[(y * w + x) * 4 + 3] > 120) dots.push({ x: c * cell, y: r * cell, d: rnd(), dx: (rnd() - 0.5) * 900, dy: (rnd() - 0.5) * 600 });
      }
    return (k, opts = {}) => {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = opts.color || color;
      const size = cell * dot;
      for (const d of dots) {
        const local = clamp((k - d.d * 0.55) / 0.45);
        if (local <= 0) continue;
        const e = 1 - Math.pow(1 - local, 4);
        const x = d.x + d.dx * (1 - e) + (cell - size) / 2;
        const y = d.y + d.dy * (1 - e) + (cell - size) / 2;
        ctx.globalAlpha = Math.min(1, local * 3) * (opts.alpha ?? 1);
        const jitter = opts.jitter ? (Math.sin(d.d * 99 + opts.jitter) > 0.92 ? 0 : 1) : 1;
        if (!jitter) continue;
        if (round > 0) {
          ctx.beginPath();
          ctx.roundRect(x, y, size, size, size * round);
          ctx.fill();
        } else ctx.fillRect(x, y, size, size);
      }
      ctx.globalAlpha = 1;
    };
  }

  /* ASCII / halftone portrait of an SVG mark. */
  function ascii(canvas, { svg, w = 1280, h = 720, cell = 9, scale = 0.9, color = "#fff", chars = " .:-=+*#%@" }) {
    const ctx = hidpi(canvas, w, h);
    const cols = Math.floor(w / cell);
    const rows = Math.floor(h / (cell * 1.25));
    let grid = null;
    const img = new Image();
    ready.push(
      new Promise((res) => {
        img.onload = () => {
          const off = document.createElement("canvas");
          off.width = cols;
          off.height = rows;
          const o = off.getContext("2d");
          const size = rows * scale;
          const aspect = img.width / img.height;
          const dw = size * aspect * 1.25;
          o.drawImage(img, (cols - dw) / 2, (rows - size) / 2, dw, size);
          const d = o.getImageData(0, 0, cols, rows).data;
          grid = [];
          for (let r = 0; r < rows; r++)
            for (let c = 0; c < cols; c++) {
              const i = (r * cols + c) * 4;
              const a = d[i + 3] / 255;
              const lum = (d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11) / 255;
              const v = a * (0.35 + 0.65 * lum);
              if (v > 0.05) grid.push({ c, r, v });
            }
          res();
        };
        img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
      })
    );
    return (k, opts = {}) => {
      ctx.clearRect(0, 0, w, h);
      if (!grid) return;
      ctx.fillStyle = opts.color || color;
      ctx.font = `600 ${cell * 1.15}px "JetBrains Mono"`;
      ctx.textBaseline = "top";
      for (const g of grid) {
        const sweep = clamp((k * (rows + 12) - g.r) / 12);
        if (sweep <= 0) continue;
        const flick = opts.t != null ? Math.sin(opts.t * 12 + g.c * 0.7 + g.r * 1.3) * 0.12 : 0;
        const idx = Math.max(1, Math.min(chars.length - 1, Math.round((g.v + flick) * sweep * (chars.length - 1))));
        ctx.fillText(chars[idx], g.c * cell, g.r * cell * 1.25);
      }
    };
  }

  /* Dot field: a flowing sine wave of dots, or a vortex ring of dots. */
  function dotField(canvas, { w = 1280, h = 720, mode = "wave", color = "#fff", accent = "#7EC8F0", seed = 11 }) {
    const ctx = hidpi(canvas, w, h);
    const rnd = seeded(seed);
    const pts = Array.from({ length: mode === "ring" ? 520 : 900 }, () => ({ a: rnd(), b: rnd(), c: rnd() }));
    return (t, k = 1) => {
      ctx.clearRect(0, 0, w, h);
      for (const q of pts) {
        let x, y, r;
        if (mode === "ring") {
          const ang = q.a * Math.PI * 2 + t * (0.25 + q.c * 0.35);
          const rad = (150 + q.b * 330) * (0.4 + 0.6 * k);
          x = w / 2 + Math.cos(ang) * rad * 1.55;
          y = h / 2 + Math.sin(ang) * rad * 0.62;
          r = 1.6 + q.c * 3.4;
        } else {
          x = q.a * w;
          const col = Math.round(x / 14) * 14;
          x = col;
          const amp = 150 * Math.exp(-Math.pow((x - w / 2) / 330, 2));
          y = h / 2 - Math.abs(Math.sin(x / 70 + t * 2.2)) * amp * k - q.b * 30 * k + 60;
          r = 2 + q.c * 1.6;
        }
        ctx.globalAlpha = 0.35 + q.c * 0.65;
        ctx.fillStyle = q.c > 0.82 ? accent : color;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    };
  }

  function coords(el, t, seed = 1) {
    const rnd = seeded(seed + Math.floor(t * 24));
    el.textContent = `x: ${Math.floor(200 + rnd() * 1300)}  y: ${Math.floor(40 + rnd() * 900)}`;
  }

  function counter(el, t, from, to, a, b, fmt = (v) => Math.round(v).toLocaleString("en-US")) {
    el.textContent = fmt(lerp(from, to, p(t, a, b, "out")));
  }

  function sfx(list) {
    window.__sfx = list.filter((e) => e && e.t != null && e.t >= 0).map((e) => ({ ...e, t: +e.t.toFixed(3) }));
  }

  Object.defineProperty(window, "__ready", { get: () => Promise.all(ready) });
  window.K = { B, w, shots, punch, flash, show, pop, type, hidpi, dotMatrix, ascii, dotField, coords, counter, sfx, seeded };
})();
