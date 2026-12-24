/* Shared pieces for the Convex sample reel: the original "live" anchor mark
   (not the Convex logo), a dashboard card, and a sparkline. */
let markId = 0;
window.markSvg = (light = false) => {
  const id = "m" + markId++;
  const tile = light ? "#ffffff" : `url(#${id}g)`;
  const ink = light ? "#2350ff" : "#fff";
  return `<svg viewBox="0 0 64 64"><defs><linearGradient id="${id}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5b80ff"/><stop offset="1" stop-color="#1638e0"/></linearGradient><linearGradient id="${id}h" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="${light ? 0 : 0.45}"/><stop offset="0.5" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>
<rect x="1" y="1" width="62" height="62" rx="17" fill="${tile}"/><rect x="1" y="1" width="62" height="62" rx="17" fill="url(#${id}h)"/><rect x="1.5" y="1.5" width="61" height="61" rx="16.5" fill="none" stroke="${light ? "#2350ff" : "#fff"}" stroke-opacity="${light ? 0.12 : 0.35}"/>
<g fill="none" stroke="${ink}" stroke-width="4.6" stroke-linecap="round" stroke-linejoin="round"><path d="M19.5 29.5a13 13 0 0 1 23.2-6.8"/><path d="M44.8 15.8l-1.6 7.6-7.4-2.2"/><path d="M44.5 34.5a13 13 0 0 1-23.2 6.8"/><path d="M19.2 48.2l1.6-7.6 7.4 2.2"/></g>
<circle cx="32" cy="32" r="4.2" fill="${ink}"/></svg>`;
};
window.MARK_SOLID = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect x="1" y="1" width="62" height="62" rx="17" fill="#ffffff"/><g fill="none" stroke="#000" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><path d="M19.5 29.5a13 13 0 0 1 23.2-6.8"/><path d="M44.8 15.8l-1.6 7.6-7.4-2.2"/><path d="M44.5 34.5a13 13 0 0 1-23.2 6.8"/><path d="M19.2 48.2l1.6-7.6 7.4 2.2"/></g><circle cx="32" cy="32" r="4.4" fill="#000"/></svg>`;
document.querySelectorAll(".mark").forEach((m) => (m.innerHTML = window.markSvg(m.classList.contains("light"))));
window.DASH = (id) => `<div class="dash">
  <div style="display:flex;justify-content:space-between;align-items:center"><h4>Orders today</h4><span class="live">Live</span></div>
  <div class="big" data-n="${id}">1,284</div>
  <svg class="spark" viewBox="0 0 300 70" style="width:100%;height:70px;margin:6px 0 10px"><path data-spark="${id}" fill="none" stroke="#2350ff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>
  <div class="rowi"><b></b><span>Ada placed an order</span><span data-r1="${id}">2s</span></div>
  <div class="rowi"><b style="background:#fff3e6"></b><span>Refund approved</span><span>14s</span></div>
  <div class="rowi"><b style="background:#e9f9f0"></b><span>New signup · Lagos</span><span>31s</span></div>
</div>`;
window.spark = (path, t, phase = 0) => {
  let d = "";
  for (let i = 0; i <= 30; i++) {
    const x = i * 10;
    const y = 52 - i * 1.1 - Math.sin(i * 0.8 + t * 3 + phase) * 7 - Math.sin(i * 0.31 + t) * 5;
    d += (i ? "L" : "M") + x + " " + y.toFixed(1);
  }
  path.setAttribute("d", d);
};
