window.GHOST = `<svg viewBox="0 0 100 110"><defs><linearGradient id="gb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#e4f2fb"/></linearGradient></defs>
<path d="M12 52 C12 24 29 7 50 7 C71 7 88 24 88 52 L88 94 Q82 104 75.5 95 Q69 86 62.5 95 Q56 104 50 95 Q44 86 37.5 95 Q31 104 24.5 95 Q18 86 12 94 Z" fill="url(#gb)"/>
<g class="eyes"><ellipse class="eye" cx="38" cy="50" rx="5.6" ry="8" fill="#1a1a1a"/><ellipse class="eye" cx="62" cy="50" rx="5.6" ry="8" fill="#1a1a1a"/><circle cx="40" cy="46" r="1.8" fill="#fff"/><circle cx="64" cy="46" r="1.8" fill="#fff"/></g>
<ellipse cx="29" cy="63" rx="6" ry="3.4" fill="#ffb3c7" opacity="0.7"/><ellipse cx="71" cy="63" rx="6" ry="3.4" fill="#ffb3c7" opacity="0.7"/>
<path d="M45 63 Q50 67 55 63" stroke="#1a1a1a" stroke-width="2.4" fill="none" stroke-linecap="round"/></svg>`;
window.blink = (root, t, times) => {
  let ry = 8;
  for (const b of times) {
    const d = Math.abs(t - b);
    if (d < 0.09) ry = Math.min(ry, 0.8 + (d / 0.09) * 7.2);
  }
  root.querySelectorAll(".eye").forEach((e) => e.setAttribute("ry", ry.toFixed(2)));
};
