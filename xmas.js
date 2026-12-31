/* Weihnachts-Theme: Lichterketten, warmes Leuchten und leiser Schnee.
   Seit 31.12.2026 ausgeschaltet (Wunsch von Berat). Mit "auto" läuft es wieder vom 1. Dezember bis 6. Januar.
   Abschalten: XMAS unten auf "off" setzen (oder Datei samt <script>/<link> entfernen).
   Testen außerhalb der Saison: ?xmas=1 an die Adresse hängen, ?xmas=0 schaltet aus. */
(() => {
  const XMAS = "off"; // "auto" | "on" | "off"

  const q = new URLSearchParams(location.search).get("xmas");
  const d = new Date(), m = d.getMonth(), day = d.getDate();
  const silvester = (m === 11 && day === 31) || (m === 0 && day === 1); // da läuft das Feuerwerk aus feiertage.js
  const season = !silvester && (m === 11 || (m === 0 && day <= 6));
  const on = q === "1" ? true : q === "0" ? false : XMAS === "on" ? true : XMAS === "off" ? false : season;
  if (!on) return;

  const root = document.documentElement;
  root.classList.add("xmas");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const small = () => innerWidth < 700;
  const NS = "http://www.w3.org/2000/svg";
  const TONES = ["w", "g", "w", "r", "w", "c"]; // warmweiß, gold, rot (Logo), kupfer

  /* ---------- Lichterkette ---------- */
  // anchors: Aufhängepunkte in px, sag: Durchhang, gap: Abstand der Birnen
  function build(host, getAnchors, opts = {}) {
    const el = document.createElement("div");
    el.className = "xg " + (opts.cls || "");
    el.setAttribute("aria-hidden", "true");
    host.appendChild(el);
    let w0 = -1, h0 = -1;
    const draw = () => {
      const w = el.clientWidth, h = el.clientHeight;
      if (!w || (w === w0 && h === h0)) return;
      w0 = w; h0 = h;
      const sag = typeof opts.sag === "function" ? opts.sag() : opts.sag || 14;
      const gap = typeof opts.gap === "function" ? opts.gap() : opts.gap || 40;
      const a = getAnchors(w, h);
      let path = "", bulbs = [], i = 0;
      for (let k = 0; k < a.length - 1; k++) {
        const [x1, y1] = a[k], [x2, y2] = a[k + 1];
        const cx = (x1 + x2) / 2, cy = (y1 + y2) / 2 + sag * 2;
        path += (k ? "" : `M${x1} ${y1}`) + `Q${cx} ${cy} ${x2} ${y2}`;
        const len = Math.hypot(x2 - x1, y2 - y1), n = Math.max(2, Math.round(len / gap));
        for (let j = 1; j < n; j++) {
          const t = j / n, u = 1 - t;
          const x = u * u * x1 + 2 * u * t * cx + t * t * x2;
          const y = u * u * y1 + 2 * u * t * cy + t * t * y2;
          const dx = 2 * u * (cx - x1) + 2 * t * (x2 - cx), dy = 2 * u * (cy - y1) + 2 * t * (y2 - cy);
          bulbs.push([x, y, Math.atan2(dy, dx) * 57.3, i++]);
        }
      }
      el.innerHTML = "";
      const svg = document.createElementNS(NS, "svg");
      svg.setAttribute("width", w); svg.setAttribute("height", h);
      const p = document.createElementNS(NS, "path");
      p.setAttribute("d", path);
      svg.appendChild(p);
      el.appendChild(svg);
      const frag = document.createDocumentFragment();
      for (const [x, y, ang, n] of bulbs) {
        const b = document.createElement("i");
        b.className = "b " + TONES[n % TONES.length];
        b.style.cssText = `left:${x.toFixed(1)}px;top:${y.toFixed(1)}px;--r:${ang.toFixed(1)}deg;--i:${n};--tw:${(2.4 + Math.random() * 3).toFixed(2)}s;--td:${(-Math.random() * 5).toFixed(2)}s`;
        frag.appendChild(b);
      }
      el.appendChild(frag);
    };
    draw();
    new ResizeObserver(draw).observe(el);
    // Birnen gehen nacheinander an, sobald die Kette ins Bild kommt
    if (reduce) el.classList.add("on");
    else new IntersectionObserver((es, o) => es.forEach(e => { if (e.isIntersecting) { el.classList.add("on"); o.disconnect(); } }), { rootMargin: "0px 0px -12% 0px" }).observe(el);
    return el;
  }

  // Durchhängende Girlande über die ganze Breite
  const swags = span => (w) => {
    const n = Math.max(2, Math.round(w / span)), a = [];
    for (let k = 0; k <= n; k++) a.push([(w * k) / n, 2]);
    return a;
  };

  const header = document.querySelector("header.top");
  if (header) build(header, swags(240), { cls: "xg-top", sag: () => (small() ? 7 : 9), gap: () => (small() ? 30 : 36) });

  const pin = document.querySelector(".film-pin");
  if (pin) build(pin, swags(260), { cls: "xg-film", sag: () => (small() ? 14 : 22), gap: () => (small() ? 32 : 42) });

  document.querySelectorAll("footer").forEach(s =>
    build(s, swags(300), { cls: "xg-sec", sag: () => (small() ? 12 : 18), gap: () => (small() ? 32 : 40) }));

  // Lichterkette entlang der Dachkante der Hero-Grafik
  const art = document.querySelector(".hero-art");
  if (art) build(art, (w, h) => {
    // gleiche Geometrie wie .roofline (viewBox 100x52, Punkte 2/46 – 50/4 – 98/46)
    const P = (x, y) => [(x / 100) * w, (y / 52) * h + 16];
    const pts = [], seg = (a, b, n) => { for (let k = 0; k < n; k++) pts.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); };
    const L = P(2, 46), T = P(50, 4), R = P(98, 46), n = small() ? 4 : 5;
    seg(L, T, n); seg(T, R, n); pts.push(R);
    return pts;
  }, { cls: "xg-roof", sag: () => (small() ? 5 : 8), gap: () => (small() ? 24 : 30) });

  /* ---------- Gruß ---------- */
  const lead = document.querySelector(".hero h1");
  if (lead) {
    const g = document.createElement("p");
    g.className = "xmas-greet";
    g.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.5l2.1 7.2 7.4.3-5.9 4.6 2.1 7.2L12 16.6l-5.7 4.2 2.1-7.2L2.5 9l7.4-.3z"/></svg>Frohe Weihnachten &amp; ein gutes neues Jahr';
    lead.parentNode.insertBefore(g, lead);
  }
  const legal = document.querySelector("footer .legal");
  if (legal) {
    const f = document.createElement("p");
    f.className = "xmas-foot";
    f.textContent = "Wir danken für Ihr Vertrauen und wünschen frohe Festtage. Ihr Team von KB Bedachungen.";
    legal.parentNode.insertBefore(f, legal);
  }

  /* ---------- Schnee ---------- */
  if (reduce) return;
  const cv = document.createElement("canvas");
  cv.className = "xmas-snow";
  cv.setAttribute("aria-hidden", "true");
  document.body.appendChild(cv);
  const ctx = cv.getContext("2d");
  const dpr = Math.min(devicePixelRatio || 1, 1.5);
  // Flocke einmal vorzeichnen: weißer Kern mit zartem Rand, damit sie auch auf hellem Grund sichtbar ist
  const spr = document.createElement("canvas"); spr.width = spr.height = 32;
  const sc = spr.getContext("2d"), gr = sc.createRadialGradient(16, 16, 0, 16, 16, 16);
  gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(.45, "rgba(255,255,255,.95)");
  gr.addColorStop(.62, "rgba(150,160,178,.38)"); gr.addColorStop(1, "rgba(150,160,178,0)");
  sc.fillStyle = gr; sc.fillRect(0, 0, 32, 32);

  let W = 0, H = 0, flakes = [];
  const make = (y) => {
    const z = Math.random(); // Tiefe: 0 = weit weg, 1 = nah
    return { x: Math.random() * W, y: y ?? Math.random() * H, z, r: 1.7 + z * 3.4, v: 14 + z * 34, ph: Math.random() * 6.28, sw: 8 + Math.random() * 18, a: .35 + z * .5 };
  };
  const size = () => {
    W = innerWidth; H = innerHeight;
    cv.width = W * dpr; cv.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const want = Math.round(Math.min(90, (W * H) / (small() ? 16000 : 19000)));
    while (flakes.length < want) flakes.push(make());
    flakes.length = want;
  };
  size();
  addEventListener("resize", size, { passive: true });

  let last = performance.now(), sy = scrollY, run = true, raf = 0;
  const tick = (now) => {
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    const ds = Math.max(-60, Math.min(60, scrollY - sy)); sy = scrollY; // Scroll-Parallaxe: nahe Flocken ziehen stärker mit
    ctx.clearRect(0, 0, W, H);
    for (const f of flakes) {
      f.ph += dt * .8;
      f.y += f.v * dt - ds * (.15 + f.z * .45);
      f.x += Math.sin(f.ph) * f.sw * dt;
      if (f.y > H + 10) Object.assign(f, make(-10));
      else if (f.y < -12) f.y += H + 20;
      if (f.x < -10) f.x = W + 8; else if (f.x > W + 10) f.x = -8;
      ctx.globalAlpha = f.a;
      const s = f.r * 2.6;
      ctx.drawImage(spr, f.x - s / 2, f.y - s / 2, s, s);
    }
    if (run) raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);
  document.addEventListener("visibilitychange", () => {
    run = !document.hidden;
    if (run) { last = performance.now(); sy = scrollY; cancelAnimationFrame(raf); raf = requestAnimationFrame(tick); }
  });
})();
