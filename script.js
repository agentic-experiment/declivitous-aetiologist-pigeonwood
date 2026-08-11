(() => {
  "use strict";

  const canvas = document.getElementById("garden");
  const ctx = canvas.getContext("2d");
  const countEl = document.getElementById("count");
  const causesEl = document.getElementById("causes");
  const beseech = document.getElementById("beseech");

  let W = 0, H = 0, dpr = 1;
  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  /* ---------- terrain (the steep descent) ---------- */
  // points from top-left to bottom-right, in viewport fractions
  const TERRAIN = [
    [0.00, 0.30], [0.15, 0.35], [0.28, 0.48], [0.40, 0.56],
    [0.55, 0.66], [0.70, 0.78], [0.88, 0.88], [1.00, 0.89],
  ];
  const terrainPt = TERRAIN.map(([fx, fy]) => () => [fx * W, fy * H]);

  function terrainInfo(x) {
    for (let i = 0; i < TERRAIN.length - 1; i++) {
      const [x1, y1] = terrainPt[i]();
      const [x2, y2] = terrainPt[i + 1]();
      if (x >= x1 && x <= x2) {
        const t = (x - x1) / (x2 - x1);
        const y = y1 + (y2 - y1) * t;
        const ang = Math.atan2(y2 - y1, x2 - x1);
        return { y, ang, nx: -Math.sin(ang), ny: Math.cos(ang), tx: Math.cos(ang), ty: Math.sin(ang) };
      }
    }
    return null;
  }

  /* ---------- the pigeonwood tree ---------- */
  function makeTree() {
    const tree = { x: 0, y: 0, ang: 0, width: 0, depth: 0, r: 0, children: [] };
    const baseX = W * 0.14, baseY = H * 0.32;
    const grow = (x, y, ang, len, width, depth) => {
      const node = { x, y, ang: ang + rand(-0.09, 0.09), width, len, depth, r: 0, children: [], leaves: [] };
      if (depth <= 0) {
        node.r = rand(H * 0.012, H * 0.022);
        node.leaves = Array.from({ length: 4 }, () => ({
          ox: rand(-1, 1) * node.r * 1.4, oy: rand(-1, 1) * node.r * 1.4,
          r: node.r * rand(0.45, 0.7), color: FOLIAGE[(Math.random() * FOLIAGE.length) | 0],
        }));
        return node;
      }
      const spread = rand(0.34, 0.46);
      node.children.push(grow(0, 0, node.ang + spread, len * rand(0.68, 0.76), width * 0.72, depth - 1));
      node.children.push(grow(0, 0, node.ang - spread, len * rand(0.62, 0.72), width * 0.7, depth - 1));
      if (Math.random() < 0.55) {
        node.children.push(grow(0, 0, node.ang + rand(-0.2, 0.2), len * rand(0.4, 0.55), width * 0.55, depth - 1));
      }
      return node;
    };
    const main = grow(baseX, baseY, -Math.PI / 2 - 0.18, H * 0.17, H * 0.011, 6);
    const bough = grow(baseX + W * 0.02, baseY + H * 0.006, -Math.PI / 2 + 0.5, H * 0.11, H * 0.008, 5);
    return { main, bough };
  }

  const BARK = "#120616";
  const FOLIAGE = ["#1e4a3d", "#2f6b56", "#4f9375"];

  // returns terminal points of a branch, swayed for a given time
  function swayEnds(node, t, out, parentEnd) {
    const sx = parentEnd ? parentEnd[0] : node.x;
    const sy = parentEnd ? parentEnd[1] : node.y;
    const sway = Math.sin(t * 1.05 + node.depth * 0.8 + sx * 0.006) * 0.028 * (node.depth + 1);
    const ang = node.ang + sway;
    const ex = sx + Math.cos(ang) * node.len;
    const ey = sy + Math.sin(ang) * node.len;
    out.push({ x1: sx, y1: sy, x2: ex, y2: ey, width: node.width, depth: node.depth });
    if (node.r) {
      out.push({ cx: ex, cy: ey, r: node.r, leaves: node.leaves, leaf: true });
      return;
    }
    for (const c of node.children) swayEnds(c, t, out, [ex, ey]);
  }

  /* ---------- the aetiologist's causes ---------- */
  const NOUNS = ["tide", "frost", "evening", "descent", "flock", "rain", "sap", "shadow", "root", "summit", "valley", "hour"];
  const VPRES = ["rises", "turns", "gathers", "falls", "remembers", "bends", "returns", "waits", "darkens", "weighs"];
  const VPAST = ["bloomed", "swayed", "leaned", "dropped", "whispered", "waited", "darkened", "turned", "clung", "spoke"];
  const PPART = ["fallen", "turned", "gathered", "descended", "returned", "withered", "bloomed", "settled"];
  const WAYS = ["precisely", "at last", "without warning", "in the long dusk", "by degrees", "exactly once", "before morning", "at the year's end"];

  const pick = (arr) => arr[(Math.random() * arr.length) | 0];
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const makeCause = () => cap(pick([
    `the ${pick(NOUNS)} ${pick(VPRES)}, because the pigeonwood ${pick(VPAST)} ${pick(WAYS)}`,
    `because the ${pick(NOUNS)} ${pick(VPAST)}, the ${pick(NOUNS)} ${pick(VPAST)} ${pick(WAYS)}`,
    `this is the cause of the ${pick(NOUNS)}: the ${pick(NOUNS)} ${pick(VPAST)} ${pick(WAYS)}`,
    `the ${pick(NOUNS)} would not have ${pick(PPART)} had the pigeonwood not ${pick(VPAST)} ${pick(WAYS)}`,
    `the ${pick(NOUNS)} ${pick(VPRES)} ${pick(WAYS)}; such is the pigeonwood's ${pick(VPAST)} doing`,
  ])) + ".";

  let established = 0;

  function establishCause() {
    established++;
    countEl.textContent = established;
    const li = document.createElement("li");
    li.textContent = makeCause();
    li.classList.add("fresh");
    causesEl.prepend(li);
    while (causesEl.children.length > 5) causesEl.removeChild(causesEl.lastChild);
  }

  /* ---------- world state ---------- */
  const fruits = [];
  const seeds = [];
  const leaves = [];
  const stars = [];

  function spawnStar() {
    stars.push({ x: rand(0, 1), y: rand(0, 0.42), r: rand(0.5, 1.6), p: rand(0, Math.PI * 2) });
  }
  for (let i = 0; i < 70; i++) spawnStar();

  function dropFruit(x, y, vx) {
    if (fruits.filter(f => !f.settled).length > 14) return;
    fruits.push({
      x, y, vx, vy: 0,
      r: rand(H * 0.0045, H * 0.007),
      settled: false, still: 0,
    });
  }

  function dropFromCanopy(aimX) {
    const x = W * rand(0.05, 0.23);
    const y = H * rand(0.06, 0.26);
    const vx = aimX != null ? (aimX - x) * 0.7 : rand(-20, 20);
    dropFruit(x, y, vx);
  }

  function gust(cx, cy) {
    for (const f of fruits) {
      if (f.settled) continue;
      const dx = f.x - cx, dy = f.y - cy;
      const d2 = dx * dx + dy * dy;
      if (d2 < 200 * 200) {
        const d = Math.sqrt(d2) || 1;
        f.vx += dx / d * 130;
        f.vy += dy / d * 130;
      }
    }
    for (const s of seeds) s.pulse = 1;
  }

  /* ---------- rendering ---------- */
  function drawSky(t) {
    const g = ctx.createLinearGradient(0, 0, 0, H * 0.75);
    g.addColorStop(0, "#150a26");
    g.addColorStop(0.55, "#3b1a4d");
    g.addColorStop(1, "#b3502f");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    for (const s of stars) {
      const a = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(t * 1.3 + s.p));
      ctx.globalAlpha = a;
      ctx.fillStyle = "#f0e2c2";
      ctx.beginPath();
      ctx.arc(s.x * W, s.y * H, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    const sx = W * 0.72, sy = H * 0.58, sr = Math.min(W, H) * 0.22;
    const glow = ctx.createRadialGradient(sx, sy, sr * 0.2, sx, sy, sr);
    glow.addColorStop(0, "rgba(246,212,154,0.95)");
    glow.addColorStop(0.4, "rgba(246,212,154,0.28)");
    glow.addColorStop(1, "rgba(246,212,154,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(sx - sr, sy - sr, sr * 2, sr * 2);
    ctx.fillStyle = "#f6d49a";
    ctx.beginPath();
    ctx.arc(sx, sy, sr * 0.16, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawHills() {
    const hill = (pts, color) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, H);
      for (const [fx, fy] of pts) ctx.lineTo(fx * W, fy * H);
      ctx.lineTo(W, H);
      ctx.closePath();
      ctx.fill();
    };
    hill([[0, 0.52], [0.3, 0.47], [0.6, 0.54], [0.85, 0.5], [1, 0.56]], "#241036");
    hill([[0, 0.56], [0.25, 0.52], [0.5, 0.59], [0.75, 0.55], [1, 0.62]], "#2c1245");
  }

  function drawTerrain() {
    const g = ctx.createLinearGradient(0, H * 0.3, 0, H);
    g.addColorStop(0, "#331347");
    g.addColorStop(1, "#17092a");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(terrainPt[0]()[0], terrainPt[0]()[1]);
    for (const pt of terrainPt) ctx.lineTo(pt()[0], pt()[1]);
    ctx.lineTo(W, H);
    ctx.lineTo(0, H);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = "rgba(217,138,79,0.8)";
    ctx.lineWidth = 1.5;
    ctx.shadowColor = "rgba(217,138,79,0.9)";
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.moveTo(terrainPt[0]()[0], terrainPt[0]()[1]);
    for (const pt of terrainPt) ctx.lineTo(pt()[0], pt()[1]);
    ctx.stroke();
    ctx.shadowBlur = 0;
  }

  function drawTree(t) {
    const lines = [];
    swayEnds(tree.main, t, lines, null);
    swayEnds(tree.bough, t, lines, null);

    for (const l of lines) {
      if (l.leaf) continue;
      ctx.strokeStyle = BARK;
      ctx.lineWidth = l.width;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(l.x1, l.y1);
      ctx.lineTo(l.x2, l.y2);
      ctx.stroke();
    }
    for (const l of lines) {
      if (!l.leaf) continue;
      for (const b of l.leaves) {
        ctx.fillStyle = b.color;
        ctx.beginPath();
        ctx.arc(l.cx + b.ox, l.cy + b.oy, b.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function drawFruit(f) {
    ctx.fillStyle = f.settled ? "#170a1c" : "#efe6cf";
    ctx.beginPath();
    ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
    ctx.fill();
    if (!f.settled) {
      ctx.fillStyle = "#170a1c";
      ctx.beginPath();
      ctx.arc(f.x - f.r * 0.3, f.y - f.r * 0.3, f.r * 0.28, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawSeeds(t) {
    for (const s of seeds) {
      const pulse = 0.75 + 0.25 * Math.sin(t * 2 + s.born);
      s.pulse = Math.max(0, (s.pulse || 0) - 0.02);
      const gr = s.r * (2.6 + pulse * 1.6) * (1 + (s.pulse || 0) * 0.6);
      const g = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, gr);
      g.addColorStop(0, `rgba(255,207,111,${0.55 * (1 + (s.pulse || 0))})`);
      g.addColorStop(1, "rgba(255,207,111,0)");
      ctx.fillStyle = g;
      ctx.fillRect(s.x - gr, s.y - gr, gr * 2, gr * 2);

      ctx.strokeStyle = "#2f6b56";
      ctx.lineWidth = Math.max(1, s.r * 0.18);
      ctx.beginPath();
      ctx.moveTo(s.x, s.y + s.r * 0.7);
      ctx.lineTo(s.x, s.y - s.r * 0.9);
      ctx.stroke();
      ctx.fillStyle = "#4f9375";
      ctx.beginPath();
      ctx.ellipse(s.x - s.r * 0.4, s.y - s.r * 0.9, s.r * 0.5, s.r * 0.2, -0.6, 0, Math.PI * 2);
      ctx.ellipse(s.x + s.r * 0.4, s.y - s.r * 0.9, s.r * 0.5, s.r * 0.2, 0.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function spawnLeaf() {
    leaves.push({
      x: W * rand(0.05, 0.25), y: H * rand(0.05, 0.3),
      vx: rand(-25, 15), vy: rand(10, 35), vr: rand(-3, 3), rot: rand(0, Math.PI * 2), a: 1,
    });
  }
  function drawLeaves(dt) {
    for (let i = leaves.length - 1; i >= 0; i--) {
      const l = leaves[i];
      l.x += l.vx * dt; l.y += l.vy * dt; l.rot += l.vr * dt;
      l.a -= dt * 0.5;
      if (l.a <= 0 || l.y > H * 0.98) { leaves.splice(i, 1); continue; }
      ctx.save();
      ctx.translate(l.x, l.y);
      ctx.rotate(l.rot);
      ctx.globalAlpha = clamp(l.a, 0, 1) * 0.8;
      ctx.fillStyle = "#4f9375";
      ctx.beginPath();
      ctx.ellipse(0, 0, 4, 1.8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }

  function vignette() {
    const g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.max(W, H) * 0.75);
    g.addColorStop(0, "rgba(10,4,20,0)");
    g.addColorStop(1, "rgba(10,4,20,0.55)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }

  /* ---------- physics ---------- */
  const G = 1900;

  function stepFruit(f, dt) {
    f.vy += G * dt;
    f.x += f.vx * dt;
    f.y += f.vy * dt;

    if (f.x > W - f.r) { f.x = W - f.r; f.vx = -Math.abs(f.vx) * 0.4; }
    if (f.x < f.r) { f.x = f.r; f.vx = Math.abs(f.vx) * 0.4; }
    if (f.y > H - f.r) { f.y = H - f.r; f.vy = 0; f.vx *= 0.9; }

    const g = terrainInfo(f.x);
    if (g && f.y + f.r > g.y) {
      f.y = g.y - f.r;
      let vn = f.vx * g.nx + f.vy * g.ny;
      let vt = f.vx * g.tx + f.vy * g.ty;
      if (vn > 0) vn = -vn * 0.5;
      vt *= Math.max(0, 1 - 1.4 * dt);
      vt += G * Math.sin(g.ang) * dt;
      const speed = Math.hypot(vn, vt);
      if (speed < 60) vt *= Math.max(0, 1 - 12 * dt); // stiction: settle near-rest fruit
      f.vx = vt * g.tx + vn * g.nx;
      f.vy = vt * g.ty + vn * g.ny;
      f.x = clamp(f.x, 0, W);
      if (speed < 16) f.still += 1; else f.still = 0;
      if (f.still > 5) {
        f.settled = true;
        seeds.push({ x: f.x, y: f.y - f.r * 0.3, r: f.r * 2, born: Math.random() * Math.PI * 2, pulse: 1 });
        if (seeds.length > 46) seeds.shift();
        establishCause();
      }
    }
  }

  /* ---------- main loop ---------- */
  let last = performance.now();
  let wind = 0;
  let pointerActive = false;
  let leafClock = 0;

  function frame(now) {
    const dt = clamp((now - last) / 1000, 0, 1 / 30);
    last = now;

    const target = pointerActive ? hoverX / W * 90 - 45 : 0;
    wind += (target - wind) * 0.06;

    for (const f of fruits) {
      if (!f.settled) { f.vx += wind * dt; stepFruit(f, dt); }
    }
    for (let i = fruits.length - 1; i >= 0; i--) {
      if (fruits[i].settled) fruits.splice(i, 1);
    }

    leafClock += dt * 1000;
    if (leafClock > 900) { spawnLeaf(); leafClock = 0; }

    drawSky(now / 1000);
    drawHills();
    drawTerrain();
    drawTree(now / 1000);
    drawLeaves(dt);
    for (const f of fruits) drawFruit(f);
    drawSeeds(now / 1000);
    vignette();

    requestAnimationFrame(frame);
  }

  /* ---------- sizing & events ---------- */
  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    tree = makeTree();
  }

  let tree;
  window.addEventListener("resize", resize);
  resize();

  beseech.addEventListener("click", (e) => {
    e.preventDefault();
    dropFromCanopy(W * rand(0.1, 0.9));
  });

  canvas.addEventListener("pointerdown", (e) => {
    dropFromCanopy(e.clientX);
    gust(e.clientX, e.clientY);
  });

  let hoverX = 0;
  canvas.addEventListener("pointermove", (e) => { hoverX = e.clientX; });
  canvas.addEventListener("pointerenter", () => { pointerActive = true; });
  canvas.addEventListener("pointerleave", () => { pointerActive = false; });

  setInterval(dropFromCanopy, 7000);
  requestAnimationFrame(frame);
})();
