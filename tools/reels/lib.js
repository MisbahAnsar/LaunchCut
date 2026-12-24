/* Deterministic timeline helpers for the LaunchCut sample reels.
   Every scene exposes window.__seek(t) and renders purely from t (seconds). */
(function () {
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, k) => a + (b - a) * k;
  const ease = {
    linear: (x) => x,
    out: (x) => 1 - Math.pow(1 - x, 3),
    in: (x) => x * x * x,
    inOut: (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2),
    outQuint: (x) => 1 - Math.pow(1 - x, 5),
    inOutQuint: (x) => (x < 0.5 ? 16 * x ** 5 : 1 - Math.pow(-2 * x + 2, 5) / 2),
    outExpo: (x) => (x === 1 ? 1 : 1 - Math.pow(2, -10 * x)),
    outBack: (x) => {
      const c1 = 1.55;
      const c3 = c1 + 1;
      return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
    },
    spring: (x) => 1 - Math.exp(-6.5 * x) * Math.cos(9 * x),
  };
  const p = (t, a, b, e = "out") => {
    if (b <= a) return t >= a ? 1 : 0;
    const k = clamp((t - a) / (b - a));
    return (typeof e === "function" ? e : ease[e])(k);
  };
  const keys = (t, frames) => {
    if (t <= frames[0][0]) return frames[0][1];
    for (let i = 1; i < frames.length; i++) {
      const [t1, v1, e] = frames[i];
      const [t0, v0] = frames[i - 1];
      if (t <= t1) return lerp(v0, v1, p(t, t0, t1, e || "inOut"));
    }
    return frames[frames.length - 1][1];
  };
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const css = (el, styles) => {
    if (!el) return;
    for (const k in styles) el.style[k] = styles[k];
  };
  const tf = (o = {}) =>
    `translate3d(${o.x || 0}px, ${o.y || 0}px, 0) scale(${o.s ?? 1}) rotate(${o.r || 0}deg)`;
  const cues = () => window.__cues || [];
  const cue = (i) => cues()[i] || { start: 0, end: 0, text: "" };
  const wordTime = (i, word) => {
    const c = cue(i);
    const idx = c.text.toLowerCase().indexOf(word.toLowerCase());
    const frac = idx < 0 ? 0 : idx / Math.max(1, c.text.length);
    return c.start + (c.end - c.start) * frac;
  };
  const fmt = (n, d = 0) => n.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
  const rise = (el, t, a, dur = 0.6, dist = 24) => {
    const k = p(t, a, a + dur, "outQuint");
    css(el, { opacity: k, transform: `translate3d(0, ${(1 - k) * dist}px, 0)` });
    return k;
  };
  const splitWords = (el) => {
    if (el.dataset.split) return $$(".w", el);
    const wrap = (text, cls) =>
      text
        .split(/(\s+)/)
        .map((w) => (/^\s+$/.test(w) || !w ? w : `<span class="w"><span class="${cls}">${w}</span></span>`))
        .join("");
    el.innerHTML = Array.from(el.childNodes)
      .map((n) => (n.nodeType === 3 ? wrap(n.textContent, "") : wrap(n.textContent, n.className)))
      .join("");
    el.dataset.split = "1";
    return $$(".w", el);
  };
  const kinetic = (el, t, a, stagger = 0.07, dur = 0.7) => {
    splitWords(el).forEach((w, i) => {
      const k = p(t, a + i * stagger, a + i * stagger + dur, "outQuint");
      css(w.firstChild, { transform: `translate3d(0, ${(1 - k) * 110}%, 0) rotate(${(1 - k) * 4}deg)`, opacity: Math.min(1, k * 1.6) });
    });
  };
  const typed = (code, n) => {
    /* code is an array of [className, text] tokens; reveal the first n characters. */
    let left = Math.max(0, Math.floor(n));
    let out = "";
    for (const [cls, text] of code) {
      if (left <= 0) break;
      const part = text.slice(0, left);
      left -= part.length;
      const safe = part.replace(/&/g, "&amp;").replace(/</g, "&lt;");
      out += cls ? `<span class="${cls}">${safe}</span>` : safe;
    }
    return out;
  };
  const codeLength = (code) => code.reduce((n, [, text]) => n + text.length, 0);
  window.R = { clamp, lerp, ease, p, keys, $, $$, css, tf, cue, cues, wordTime, fmt, rise, kinetic, splitWords, typed, codeLength };
})();
