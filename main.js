/* Reperage — site vitrine
 * Everything in the demo is drawn from one small floor plan (metres):
 * the 2D plan, the title-block sheet, the extruded model and the point cloud.
 */

// URL of the application. Leave empty to keep the buttons on the page.
const APP_URL = "https://app.reperage.pro";

// Two palettes: the printed sheet stays on white paper, the app views are dark.
const PAPER = {
  ink: "#17161b",
  orange: "#e8622c",
  teal: "#1f8a84",
  accent: "#4b3a9a",
  grey: "#a3a1ab",
  markerText: "#fff",
  zoneFill: 0.16,
};
const DARK = {
  ink: "#eceaf9",
  orange: "#ff7d4a",
  teal: "#2fd6c1",
  accent: "#a99bff",
  grey: "#7d7b94",
  markerText: "#0b0b14",
  zoneFill: 0.2,
};
const INK = PAPER.ink;
const ORANGE = PAPER.orange;
const TEAL = PAPER.teal;
const ACCENT = PAPER.accent;
const GREY = PAPER.grey;

/* ───────────── Plan data (metres) ───────────── */
const PLAN = { w: 18, h: 11, wallT: 0.25, wallH: 2.6 };

// [x1, y1, x2, y2]
const WALLS = [
  [0, 0, 18, 0],
  [18, 0, 18, 7],
  [18, 7, 12, 7],
  [12, 7, 12, 11],
  [12, 11, 6.4, 11],
  [5, 11, 0, 11],
  [0, 11, 0, 0],
  [6, 0, 6, 2.2],
  [6, 3.2, 6, 6],
  [0, 6, 2, 6],
  [3, 6, 8, 6],
  [9, 6, 12, 6],
  [12, 0, 12, 3],
  [12, 4, 12, 7],
];

// hinge, open leaf end, closed end
const DOORS = [
  [6, 2.2, 5, 2.2, 6, 3.2],
  [2, 6, 2, 7, 3, 6],
  [9, 6, 9, 7, 8, 6],
  [12, 4, 13, 4, 12, 3],
  [5, 11, 5, 9.6, 6.4, 11],
];

const FLOOR = [
  [0, 0],
  [18, 0],
  [18, 7],
  [12, 7],
  [12, 11],
  [0, 11],
];

const ZONES = [
  {
    color: "orange",
    pts: [
      [0.13, 0.13],
      [5.87, 0.13],
      [5.87, 5.87],
      [0.13, 5.87],
    ],
  },
  {
    color: "teal",
    pts: [
      [12.13, 0.13],
      [17.87, 0.13],
      [17.87, 6.87],
      [12.13, 6.87],
    ],
  },
];

const CRACK = [
  [1.2, 9.6],
  [3.4, 8.3],
  [5.6, 9.2],
  [8.2, 7.6],
  [10.6, 8.4],
];

const MARKERS = [
  [7.4, 1.4],
  [10.6, 1.7],
  [9, 4.4],
  [10.4, 10],
];

const ROOMS = [
  ["Local technique", 3, 3],
  ["Atelier", 9, 3],
  ["Stockage", 15, 3.5],
  ["Hall", 8.2, 10.1],
];

/* ───────────── SVG builders ───────────── */
const S = 40; // px per metre
const px = (m) => +(m * S).toFixed(1);
const poly = (pts) => pts.map(([x, y]) => `${px(x)},${px(y)}`).join(" ");

function planMarkup({ animated = false, mono = false, theme: T = PAPER } = {}) {
  const wallColor = mono ? "#8f8d96" : T.ink;
  const cls = (name, delay) => (animated ? ` class="${name}" style="--d:${delay}s"` : "");

  const walls = WALLS.map(
    ([x1, y1, x2, y2]) => `<line x1="${px(x1)}" y1="${px(y1)}" x2="${px(x2)}" y2="${px(y2)}"/>`,
  ).join("");

  const doors = DOORS.map(([hx, hy, lx, ly, cx, cy]) => {
    const r = px(Math.hypot(lx - hx, ly - hy));
    const sweep = (lx - hx) * (cy - hy) - (ly - hy) * (cx - hx) > 0 ? 1 : 0;
    return `<path d="M${px(hx)} ${px(hy)}L${px(lx)} ${px(ly)}A${r} ${r} 0 0 ${sweep} ${px(cx)} ${px(cy)}"/>`;
  }).join("");

  const rooms = ROOMS.map(
    ([label, x, y]) => `<text x="${px(x)}" y="${px(y)}" text-anchor="middle">${label}</text>`,
  ).join("");

  let annotations = "";
  if (!mono) {
    const zones = ZONES.map(
      (z, i) =>
        `<polygon${cls("a-fade", 0.3 + i * 0.4)} points="${poly(z.pts)}" fill="${T[z.color]}" fill-opacity="${T.zoneFill}" stroke="${T[z.color]}" stroke-width="2"/>`,
    ).join("");
    const crack = `<polyline${cls("a-draw", 1.1)} pathLength="1" points="${poly(CRACK)}" fill="none" stroke="${T.accent}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`;
    const markers = MARKERS.map(
      ([x, y], i) =>
        `<g${cls("a-pop", 1.9 + i * 0.12)}><circle cx="${px(x)}" cy="${px(y)}" r="12" fill="${T.ink}"/><text x="${px(x)}" y="${px(y) + 4.4}" text-anchor="middle" font-size="12.5" font-weight="600" fill="${T.markerText}">${i + 1}</text></g>`,
    ).join("");
    annotations = zones + crack + markers;
  }

  return `
    <g font-family="'DM Sans', sans-serif">
      <g fill="${T.grey}" font-size="12">${rooms}</g>
      ${annotations ? annotations.replace(/^/, "") : ""}
      <g fill="none" stroke="${wallColor}" stroke-width="1" opacity=".55">${doors}</g>
      <g stroke="${wallColor}" stroke-width="${px(PLAN.wallT)}" stroke-linecap="square">${walls}</g>
    </g>`;
}

// Dimension lines + scale bar, drawn around the plan.
function planDressing(T = PAPER) {
  const GREY = T.grey;
  const W = px(PLAN.w);
  const H = px(PLAN.h);
  const tick = (x, y, v) =>
    v ? `<path d="M${x - 5} ${y}h10"/>` : `<path d="M${x} ${y - 5}v10"/>`;
  return `
    <g font-family="'DM Sans', sans-serif" font-size="11.5" fill="${GREY}" stroke="none">
      <g stroke="${GREY}" stroke-width="1" fill="none">
        <path d="M0 -30H${W}"/>${tick(0, -30)}${tick(W, -30)}
        <path d="M-30 0V${H}"/>${tick(-30, 0, true)}${tick(-30, H, true)}
      </g>
      <text x="${W / 2}" y="-37" text-anchor="middle">18,00</text>
      <text transform="translate(-37 ${H / 2}) rotate(-90)" text-anchor="middle">11,00</text>
      <g transform="translate(0 ${H + 34})">
        <rect width="${px(5)}" height="5" fill="none" stroke="${GREY}"/>
        <rect width="${px(1)}" height="5" fill="${GREY}"/>
        <rect x="${px(2)}" width="${px(1)}" height="5" fill="${GREY}"/>
        <rect x="${px(4)}" width="${px(1)}" height="5" fill="${GREY}"/>
        <text y="20">0</text>
        <text x="${px(5)}" y="20" text-anchor="end">5 m</text>
      </g>
    </g>`;
}

function planSvg() {
  return `<svg viewBox="-56 -58 800 566" role="img" aria-label="Plan de repérage annoté : zones, fissure et carottages">
    ${planDressing(DARK)}${planMarkup({ animated: true, theme: DARK })}
  </svg>`;
}

// A3 landscape sheet with legend and title block.
function sheetSvg() {
  const legendRows = [
    [`<rect width="16" height="16" rx="2" fill="${ORANGE}" fill-opacity=".2" stroke="${ORANGE}" stroke-width="1.5"/>`, "Étanchéité à reprendre", "32,9 m²"],
    [`<rect width="16" height="16" rx="2" fill="${TEAL}" fill-opacity=".2" stroke="${TEAL}" stroke-width="1.5"/>`, "Revêtement à déposer", "38,7 m²"],
    [`<path d="M0 8h16" stroke="${ACCENT}" stroke-width="3" stroke-linecap="round"/>`, "Fissure à traiter", "10,5 ml"],
    [`<circle cx="8" cy="8" r="7.5" fill="${INK}"/>`, "Carottage", "4 u"],
  ]
    .map(
      ([sw, label, qty], i) => `
      <g transform="translate(0 ${34 + i * 34})">
        ${sw}
        <text x="28" y="12.5" font-size="13.5" fill="${INK}">${label}</text>
        <text x="250" y="12.5" font-size="13.5" font-weight="500" fill="${INK}" text-anchor="end">${qty}</text>
        <path d="M0 26H250" stroke="#e7e5df"/>
      </g>`,
    )
    .join("");

  const cell = (x, y, label, value, size = 13.5) => `
    <text x="${x + 10}" y="${y + 16}" font-size="8" letter-spacing=".8" fill="${GREY}">${label}</text>
    <text x="${x + 10}" y="${y + 36}" font-size="${size}" font-weight="500" fill="${INK}">${value}</text>`;

  // title block: 420 x 168 at (744, 648)
  const tb = `
    <g transform="translate(744 648)" font-family="'DM Sans', sans-serif">
      <rect width="420" height="168" fill="#fff" stroke="${INK}" stroke-width="1.5"/>
      <path d="M0 56H420M0 118H420M118 0V56M84 118V168M178 118V168M252 118V168M326 118V168" stroke="${INK}" stroke-width="1"/>
      <rect x="14" y="13" width="90" height="30" rx="3" fill="none" stroke="${GREY}" stroke-dasharray="3 3"/>
      <text x="59" y="32" font-size="8.5" letter-spacing=".8" fill="${GREY}" text-anchor="middle">VOTRE LOGO</text>
      ${cell(118, 2, "PROJET", "Réhabilitation de la Halle B", 15)}
      <text x="12" y="82" font-size="19" font-weight="600" letter-spacing="-.2" fill="${INK}">Plan de repérage</text>
      <text x="12" y="103" font-size="12.5" fill="#6b6975">Rez-de-chaussée · Désordres et reprises</text>
      ${cell(0, 120, "ÉCHELLE", "1:100")}
      ${cell(84, 120, "DATE", "24/12/2026")}
      ${cell(178, 120, "INDICE", "A")}
      ${cell(252, 120, "FORMAT", "A3")}
      ${cell(326, 120, "N° PLAN", "REP-001")}
    </g>`;

  return `<svg viewBox="0 0 1188 840" role="img" aria-label="Planche A3 avec plan de repérage, légende et cartouche">
    <rect x="24" y="24" width="1140" height="792" fill="none" stroke="${INK}" stroke-width="1.5"/>
    <g transform="translate(96 104)">${planDressing()}${planMarkup()}</g>
    <g transform="translate(884 96)" font-family="'DM Sans', sans-serif">
      <text font-size="10" letter-spacing="1.2" fill="${GREY}" y="10">LÉGENDE</text>
      <path d="M0 22H250" stroke="${INK}"/>
      ${legendRows}
    </g>
    <g transform="translate(1104 600)" fill="none" stroke="${INK}" stroke-width="1.2">
      <circle r="18"/><path d="M0 -26V26M-6 -14 0 -26 6 -14" /><text y="-32" text-anchor="middle" font-family="'DM Sans', sans-serif" font-size="11" fill="${INK}" stroke="none">N</text>
    </g>
    ${tb}
  </svg>`;
}

// The "before": the same plan as a slide, annotated by hand in an office suite.
function beforeSvg() {
  const red = "#e0251b";
  const arrow = (x1, y1, x2, y2) => {
    const a = Math.atan2(y2 - y1, x2 - x1);
    const h = 20;
    const p = (d) => `${(x2 - h * Math.cos(a + d)).toFixed(1)},${(y2 - h * Math.sin(a + d)).toFixed(1)}`;
    return `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="${red}" stroke-width="5" fill="none"/><polygon points="${x2},${y2} ${p(0.45)} ${p(-0.45)}" fill="${red}"/>`;
  };
  return `<svg viewBox="0 0 1188 840" role="img" aria-label="Le même plan annoté à la main dans un logiciel de présentation" font-family="Calibri, Arial, Helvetica, sans-serif">
    <rect width="1188" height="840" fill="#fff"/>
    <text x="70" y="96" font-size="44" fill="#333">Plan RDC – zones à reprendre (v3 FINAL)</text>
    <g transform="translate(150 200) scale(1.12 .94)" opacity=".62" style="filter:blur(.7px)">
      <rect x="-22" y="-22" width="764" height="484" fill="#f1f1f1"/>
      ${planMarkup({ mono: true })}
    </g>
    <ellipse cx="290" cy="322" rx="150" ry="118" fill="none" stroke="${red}" stroke-width="5" transform="rotate(-6 290 322)"/>
    <rect x="812" y="212" width="178" height="246" fill="#ffe94d" fill-opacity=".5"/>
    ${arrow(560, 660, 400, 470)}
    ${arrow(1010, 610, 930, 480)}
    ${arrow(640, 250, 590, 330)}
    <g font-size="27" fill="#111">
      <rect x="430" y="664" width="330" height="52" fill="#fff" stroke="#111" stroke-width="1.5"/>
      <text x="444" y="699">Étanchéité à refaire ici !!</text>
      <rect x="880" y="614" width="250" height="88" fill="#fff" stroke="#111" stroke-width="1.5"/>
      <text x="894" y="648">Sol à déposer</text>
      <text x="894" y="684" fill="${red}">≈ 40 m² ??</text>
      <rect x="560" y="198" width="190" height="50" fill="#fff" stroke="#111" stroke-width="1.5"/>
      <text x="574" y="232">carottages x4</text>
    </g>
    <text x="70" y="792" font-size="22" fill="#888">Échelle : voir plan d'origine</text>
    <text x="1118" y="792" font-size="22" fill="#888" text-anchor="end">3</text>
  </svg>`;
}

/* ───────────── Canvas helpers ───────────── */
function fitCanvas(canvas) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const { width, height } = canvas.getBoundingClientRect();
  const w = Math.round(width * dpr);
  const h = Math.round(height * dpr);
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  return { w, h, dpr };
}

// Orthographic camera turning around the vertical axis, looking down by `elev`.
function makeProjector(theta, elev, scale, cx, cy) {
  const c = Math.cos(theta);
  const s = Math.sin(theta);
  const se = Math.sin(elev);
  const ce = Math.cos(elev);
  return {
    c,
    s,
    point(x, y, z) {
      const X = x - PLAN.w / 2;
      const Y = y - PLAN.h / 2;
      const xr = X * c - Y * s;
      const yr = X * s + Y * c;
      return [cx + xr * scale, cy + (yr * se - z * ce) * scale, yr * ce + z * se];
    },
  };
}

const easeOut = (t) => 1 - Math.pow(1 - Math.min(Math.max(t, 0), 1), 3);

/* ───────────── 3D model ───────────── */
// Walls are cut into short boxes so that a simple painter's sort is reliable.
const WALL_BOXES = (() => {
  const h = PLAN.wallT / 2;
  const boxes = [];
  for (const [x1, y1, x2, y2] of WALLS) {
    const len = Math.hypot(x2 - x1, y2 - y1);
    const ux = (x2 - x1) / len;
    const uy = (y2 - y1) / len;
    const nx = -uy;
    const ny = ux;
    const n = Math.ceil((len + 2 * h) / 0.7);
    for (let i = 0; i < n; i++) {
      const a = -h + ((len + 2 * h) * i) / n;
      const b = -h + ((len + 2 * h) * (i + 1)) / n;
      const ax = x1 + ux * a;
      const ay = y1 + uy * a;
      const bx = x1 + ux * b;
      const by = y1 + uy * b;
      boxes.push({
        // corners: a+n, b+n, b-n, a-n
        q: [
          [ax + nx * h, ay + ny * h],
          [bx + nx * h, by + ny * h],
          [bx - nx * h, by - ny * h],
          [ax - nx * h, ay - ny * h],
        ],
        // outward normals of edges 0-1, 1-2, 2-3, 3-0
        n: [
          [nx, ny],
          [ux, uy],
          [-nx, -ny],
          [-ux, -uy],
        ],
        // end caps only at real wall ends
        skip: [false, i !== n - 1, false, i !== 0],
      });
    }
  }
  return boxes;
})();

function fillPoly(ctx, pts, fill) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.strokeStyle = fill;
  ctx.fill();
  ctx.stroke();
}

function render3d(canvas, time, age) {
  const { w, h, dpr } = fitCanvas(canvas);
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, w, h);

  const narrow = w / h < 1.1;
  const scale = narrow ? Math.min(w / 21, h / 22) : Math.min(w / 25, h / 15);
  const theta = -0.55 + 0.22 * Math.sin(time * 0.35);
  const P = makeProjector(theta, 0.86, scale, narrow ? w / 2 : w * 0.44, narrow ? h * 0.36 : h * 0.56);
  const H = PLAN.wallH * easeOut(age / 1.4);

  ctx.lineJoin = "round";
  ctx.lineWidth = 0.8 * dpr;

  // floor slab
  const m = PLAN.wallT / 2;
  const slab = [
    [-m, -m],
    [18 + m, -m],
    [18 + m, 7 + m],
    [12 + m, 7 + m],
    [12 + m, 11 + m],
    [-m, 11 + m],
  ];
  ctx.save();
  ctx.shadowColor = "rgba(110,84,255,.55)";
  ctx.shadowBlur = 70 * dpr;
  ctx.shadowOffsetY = 14 * dpr;
  fillPoly(ctx, slab.map(([x, y]) => P.point(x, y, 0)), "#15152a");
  ctx.restore();
  ctx.lineWidth = 1 * dpr;
  ctx.strokeStyle = "rgba(169,155,255,.55)";
  ctx.stroke();

  // annotations lying on the floor
  for (const z of ZONES) {
    const pts = z.pts.map(([x, y]) => P.point(x, y, 0));
    ctx.globalAlpha = 0.22;
    fillPoly(ctx, pts, DARK[z.color]);
    ctx.globalAlpha = 1;
    ctx.lineWidth = 1.6 * dpr;
    ctx.strokeStyle = DARK[z.color];
    ctx.stroke();
  }
  ctx.beginPath();
  CRACK.forEach(([x, y], i) => {
    const p = P.point(x, y, 0);
    if (i) ctx.lineTo(p[0], p[1]);
    else ctx.moveTo(p[0], p[1]);
  });
  ctx.lineWidth = 2.4 * dpr;
  ctx.lineCap = "round";
  ctx.strokeStyle = DARK.accent;
  ctx.stroke();
  ctx.fillStyle = DARK.ink;
  for (const [x, y] of MARKERS) {
    const p = P.point(x, y, 0);
    ctx.beginPath();
    ctx.ellipse(p[0], p[1], 0.26 * scale, 0.26 * scale * Math.sin(0.86), 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // walls
  const faces = [];
  for (const box of WALL_BOXES) {
    const base = box.q.map(([x, y]) => P.point(x, y, 0));
    const top = box.q.map(([x, y]) => P.point(x, y, H));
    for (let i = 0; i < 4; i++) {
      if (box.skip[i]) continue;
      const [nx, ny] = box.n[i];
      const facing = nx * P.s + ny * P.c; // towards the camera when > 0
      if (facing <= 0) continue;
      const j = (i + 1) % 4;
      const side = nx * P.c - ny * P.s; // left / right, for shading
      const v = Math.round(74 + 20 * side + 12 * facing);
      faces.push({
        d: (base[i][2] + base[j][2] + top[i][2] + top[j][2]) / 4,
        pts: [base[i], base[j], top[j], top[i]],
        fill: `rgb(${v},${v + 2},${v + 46})`,
      });
    }
    faces.push({
      d: (top[0][2] + top[1][2] + top[2][2] + top[3][2]) / 4 + 0.01,
      pts: top,
      fill: "#cfc8ff",
    });
  }
  faces.sort((a, b) => a.d - b.d);
  ctx.lineWidth = 0.8 * dpr;
  for (const f of faces) fillPoly(ctx, f.pts, f.fill);
}

/* ───────────── Point cloud ───────────── */
function mulberry32(seed) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const RAMP_STEPS = 28;
const RAMP = (() => {
  const stops = [
    [91, 75, 214],
    [63, 184, 173],
    [243, 192, 107],
  ];
  return Array.from({ length: RAMP_STEPS }, (_, i) => {
    const t = (i / (RAMP_STEPS - 1)) * 2;
    const k = Math.min(Math.floor(t), 1);
    const f = t - k;
    const c = stops[k].map((v, n) => Math.round(v + (stops[k + 1][n] - v) * f));
    return `rgb(${c[0]},${c[1]},${c[2]})`;
  });
})();

const CLOUD = (() => {
  const rnd = mulberry32(7);
  const jit = (a) => (rnd() - 0.5) * a;
  const pts = [];
  const add = (x, y, z) => pts.push([x, y, Math.max(0, z), rnd()]);
  const inFloor = (x, y) => x >= 0 && y >= 0 && ((x <= 18 && y <= 7) || (x <= 12 && y <= 11));

  // walls: two scanned faces each, denser near the floor like a tripod scan
  for (const [x1, y1, x2, y2] of WALLS) {
    const len = Math.hypot(x2 - x1, y2 - y1);
    const nx = -(y2 - y1) / len;
    const ny = (x2 - x1) / len;
    for (let i = 0; i < len * 380; i++) {
      const t = rnd();
      const side = rnd() < 0.5 ? 0.125 : -0.125;
      add(
        x1 + (x2 - x1) * t + nx * side + jit(0.03),
        y1 + (y2 - y1) * t + ny * side + jit(0.03),
        Math.pow(rnd(), 1.25) * PLAN.wallH,
      );
    }
  }
  // floor
  for (let i = 0; i < 3800; ) {
    const x = rnd() * 18;
    const y = rnd() * 11;
    if (!inFloor(x, y)) continue;
    add(x, y, Math.abs(jit(0.04)));
    i++;
  }
  // a few objects left on site
  const crates = [
    [13.4, 1.2, 2.2, 1.2, 1.3],
    [2, 8.4, 2.4, 1.3, 0.9],
    [8.2, 1.6, 1.1, 1.1, 1.6],
    [15.6, 4.6, 1.2, 1.4, 0.7],
  ];
  for (const [x, y, w, d, hh] of crates) {
    for (let i = 0; i < 520; i++) {
      const u = rnd();
      const v = rnd();
      const face = Math.floor(rnd() * 5);
      if (face === 0) add(x + u * w, y + v * d, hh);
      else if (face === 1) add(x + u * w, y, v * hh);
      else if (face === 2) add(x + u * w, y + d, v * hh);
      else if (face === 3) add(x, y + u * d, v * hh);
      else add(x + w, y + u * d, v * hh);
    }
  }
  // stray returns
  for (let i = 0; i < 260; i++) add(-1.5 + rnd() * 21, -1.5 + rnd() * 14, rnd() * 3.2);

  // group by colour bucket: one fillStyle change per bucket
  const buckets = Array.from({ length: RAMP_STEPS }, () => []);
  for (const p of pts) {
    const b = Math.min(RAMP_STEPS - 1, Math.floor((p[2] / 2.8) * RAMP_STEPS));
    buckets[b].push(p);
  }
  return buckets;
})();

function renderCloud(canvas, time, age) {
  const { w, h, dpr } = fitCanvas(canvas);
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, w, h);

  const narrow = w / h < 1.1;
  const scale = narrow ? Math.min(w / 22, h / 22) : Math.min(w / 26, h / 15.5);
  const P = makeProjector(-0.5 + time * 0.16, 0.72, scale, narrow ? w / 2 : w * 0.44, narrow ? h * 0.36 : h * 0.57);
  const shown = easeOut(age / 1.8);
  const size = Math.max(1, 1.4 * dpr);

  ctx.globalAlpha = 0.9;
  for (let b = 0; b < RAMP_STEPS; b++) {
    ctx.fillStyle = RAMP[b];
    for (const p of CLOUD[b]) {
      if (p[3] > shown) continue;
      const q = P.point(p[0], p[1], p[2]);
      ctx.fillRect(q[0], q[1], size, size);
    }
  }
  ctx.globalAlpha = 1;
}

/* ───────────── Page wiring ───────────── */
document.addEventListener("DOMContentLoaded", () => {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (APP_URL) {
    document.querySelectorAll("[data-app-link]").forEach((a) => (a.href = APP_URL));
  }

  // static drawings
  document.querySelector("[data-plan]").innerHTML = planSvg();
  document.querySelectorAll("[data-sheet]").forEach((el) => (el.innerHTML = sheetSvg()));
  document.querySelector("[data-before]").innerHTML = beforeSvg();

  // nav border
  const nav = document.querySelector(".nav");
  const onScroll = () => nav.classList.toggle("is-scrolled", window.scrollY > 8);
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  // demo
  const tabsEl = document.querySelector(".tabs");
  const tabs = [...document.querySelectorAll(".tab")];
  const scenes = [...document.querySelectorAll(".scene")];
  const order = tabs.map((t) => t.dataset.scene);
  const canvases = {
    "3d": document.querySelector('[data-canvas="3d"]'),
    cloud: document.querySelector('[data-canvas="cloud"]'),
  };
  const renderers = { "3d": render3d, cloud: renderCloud };

  let current = "plan";
  let sceneStart = performance.now();
  let stageVisible = false;
  let cycling = false;
  let timer = 0;
  let raf = 0;

  function frame(now) {
    raf = 0;
    const render = renderers[current];
    if (!render || !stageVisible) return;
    const age = reduceMotion ? 10 : (now - sceneStart) / 1000;
    render(canvases[current], reduceMotion ? 0 : now / 1000, age);
    if (!reduceMotion) raf = requestAnimationFrame(frame);
  }
  const kick = () => {
    if (!raf) raf = requestAnimationFrame(frame);
  };

  function show(name) {
    current = name;
    sceneStart = performance.now();
    tabs.forEach((t) => {
      const on = t.dataset.scene === name;
      t.classList.toggle("is-active", on);
      t.setAttribute("aria-selected", String(on));
      // keep the active tab in view when the tab bar scrolls (small screens)
      if (on) tabsEl.scrollTo({ left: t.offsetLeft - (tabsEl.clientWidth - t.offsetWidth) / 2 });
    });
    scenes.forEach((s) => s.classList.toggle("is-active", s.dataset.scene === name));
    kick();
  }

  function schedule() {
    clearTimeout(timer);
    if (!cycling || !stageVisible) return;
    const ms = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--cycle")) || 5600;
    timer = setTimeout(() => {
      show(order[(order.indexOf(current) + 1) % order.length]);
      schedule();
    }, ms);
  }

  function stopCycling() {
    cycling = false;
    clearTimeout(timer);
    tabsEl.classList.remove("is-cycling");
  }

  tabs.forEach((t) =>
    t.addEventListener("click", () => {
      stopCycling();
      show(t.dataset.scene);
    }),
  );
  tabsEl.addEventListener("keydown", (e) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    const i = (order.indexOf(current) + (e.key === "ArrowRight" ? 1 : order.length - 1)) % order.length;
    stopCycling();
    show(order[i]);
    tabs[i].focus();
  });

  new IntersectionObserver(
    ([entry]) => {
      stageVisible = entry.isIntersecting;
      if (stageVisible) {
        if (!reduceMotion && !cycling && !tabsEl.dataset.touched) {
          cycling = true;
          tabsEl.classList.add("is-cycling");
          show(current); // restart the progress bar with the timer
        }
        kick();
        schedule();
      } else {
        clearTimeout(timer);
      }
    },
    { threshold: 0.35 },
  ).observe(document.querySelector(".stage"));

  tabsEl.addEventListener("click", () => (tabsEl.dataset.touched = "1"));
  window.addEventListener("resize", kick);

  // copy the plugin prompt
  const copyBtn = document.querySelector("[data-copy-prompt]");
  const promptEl = document.querySelector("[data-prompt]");
  if (copyBtn && promptEl) {
    copyBtn.addEventListener("click", async () => {
      const text = promptEl.textContent;
      try {
        await navigator.clipboard.writeText(text);
      } catch {
        const ta = document.createElement("textarea");
        ta.value = text;
        ta.style.cssText = "position:fixed;opacity:0";
        document.body.append(ta);
        ta.select();
        document.execCommand("copy");
        ta.remove();
      }
      copyBtn.textContent = "Prompt copié";
      setTimeout(() => (copyBtn.textContent = "Copier le prompt"), 1800);
    });
  }

  // pointer spotlight on feature cards
  document.querySelectorAll(".feature").forEach((el) =>
    el.addEventListener("pointermove", (e) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty("--mx", `${e.clientX - r.left}px`);
      el.style.setProperty("--my", `${e.clientY - r.top}px`);
    }),
  );

  // reveal on scroll
  const revealables = document.querySelectorAll(
    ".section__head, .compare__item, .features, .prompt-cta, .steps li, .facts, .cta",
  );
  if (reduceMotion || !("IntersectionObserver" in window)) return;
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        e.target.classList.add("is-in");
        io.unobserve(e.target);
      }
    },
    { threshold: 0.15, rootMargin: "0px 0px -6% 0px" },
  );
  revealables.forEach((el, i) => {
    el.classList.add("reveal");
    el.style.transitionDelay = `${(i % 3) * 70}ms`;
    io.observe(el);
  });
});
