// Generates the Reperage wordmark and icon as SVG.
// Without colour the wordmark is the floor plan of a long building: hatched concrete
// walls, thinner partitions, doors, a stair, two columns. The letters are the
// stretches of wall gone over with a highlighter.   Usage: node tools/make-logo.js assets
const fs = require("fs");
const INK = "#17161b";
const HL = { yellow: "#ffe71a", pink: "#ff69aa", green: "#48e080", orange: "#ffa032", blue: "#5cc8ff" };
const W = 4, H = 6, GAP = 2;

// Wall centre lines, in a 4 x 6 box per letter (y down):
// [x1, y1, x2, y2, startCap, endCap, kind]
// caps: "c" squared corner / closed end, "j" joins into another wall, "f" free cut end,
//       "o" runs off the drawing (left open)
// kind: "b" concrete (béton, thick, hatched), "p" partition (cloison, thin)
const b = (x1, y1, x2, y2, c1 = "c", c2 = "c") => [x1, y1, x2, y2, c1, c2, "b"];
const p = (x1, y1, x2, y2, c1 = "c", c2 = "c") => [x1, y1, x2, y2, c1, c2, "p"];
const L = {
  R: [b(0, 6, 0, 0), b(0, 0, 4, 0), p(4, 0, 4, 3, "j", "c"), p(4, 3, 0, 3, "c", "j"), p(1.7, 3, 4, 6, "j", "j")],
  E: [b(0, 0, 0, 6), b(0, 0, 4, 0), p(0, 3, 3, 3, "j", "c"), b(0, 6, 4, 6)],
  P: [b(0, 6, 0, 0), b(0, 0, 4, 0), p(4, 0, 4, 3, "j", "c"), p(4, 3, 0, 3, "c", "j")],
  A: [b(0, 6, 2, 0, "j", "j"), b(2, 0, 4, 6, "j", "j"), p(0.9, 3.3, 3.1, 3.3, "j", "j")],
  G: [b(4, 0, 0, 0), b(0, 0, 0, 6), b(0, 6, 4, 6), p(4, 6, 4, 3, "j", "c"), p(4, 3, 2, 3)],
};
// the accent of the É is a stretch of a longer slanted partition in the room above
const ACCENT = p(1.5, -1.05, 3.1, -2.05, "j", "j");
const WORD = [["R", "yellow"], ["E", "pink"], ["P", "green"], ["É", "orange"], ["R", "blue"], ["A", "yellow"], ["G", "pink"], ["E", "green"]];

const f = (n) => +n.toFixed(3);
let seed = 3;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5;

// the segment, lengthened (or shortened) at each end according to its caps
function seg([x1, y1, x2, y2, c1, c2], ox, ext, wobble = 0) {
  const len = Math.hypot(x2 - x1, y2 - y1);
  const ux = (x2 - x1) / len, uy = (y2 - y1) / len;
  const a = ext[c1], e = ext[c2];
  const j = () => rnd() * wobble;
  return `M${f(ox + x1 - ux * a - uy * j())} ${f(y1 - uy * a + ux * j())}L${f(ox + x2 + ux * e - uy * j())} ${f(y2 + uy * e + ux * j())}`;
}

// walls: [segment, offsetX, tone, hatched]. o.b / o.p: wall thickness per kind,
// o.t: line thickness, o.tones: line colour per tone (painted in that order, so the
// last one wins at junctions), o.hatch: [spacing, line width, colour], o.fade: [top, bottom]
function draw(walls, fills, symbols, o) {
  const { t, id } = o;
  const outer = (T) => ({ c: T / 2, j: 0, f: 0, o: 0 });
  const inner = (T) => ({ c: T / 2 - t, j: 0, f: -t, o: 0.05 });
  const fillExt = (T) => ({ c: T / 2 - t / 2, j: 0, f: -t / 2, o: 0 });
  const d = (list, ext) => list.map(([s, ox]) => seg(s, ox, ext(o[s[6]]))).join("");
  const kind = (k) => walls.filter(([s]) => s[6] === k);
  // o.animate: the strokes are laid down one after the other, letter by letter, held,
  // wiped, and laid down again. Every stroke runs on the same clock (LOOP seconds) with
  // its own keyframes, so the wipe at the end of the cycle stays in step.
  const LOOP = 10, STROKE = 0.24;
  let start = 0.5, lastOx = null, frames = "";
  const pc = (sec) => f((sec / LOOP) * 100);
  const marks = fills
    .map(([s, ox, color], i) => {
      let anim = "";
      if (o.animate) {
        if (lastOx !== null && ox !== lastOx) start += 0.1; // lift the pen between letters
        lastOx = ox;
        frames += `@keyframes m${i}{0%,${pc(start)}%{stroke-dashoffset:1}${pc(start + STROKE)}%,100%{stroke-dashoffset:0}}`;
        anim = ` class="m" pathLength="1" style="animation-name:m${i}"`;
        start += 0.11;
      }
      return `<path${anim} d="${seg(s, ox, fillExt(o[s[6]]), 0.06)}" stroke="${HL[color]}" stroke-width="${f(o[s[6]] - t)}"/>`;
    })
    .join("");
  const style = o.animate
    ? `<style>.m{stroke-dasharray:1;stroke-dashoffset:1;animation:${LOOP}s cubic-bezier(.3,.6,.3,1) infinite}.ms{animation:mw ${LOOP}s linear infinite}${frames}@keyframes mw{0%,88%{opacity:.9}95%,100%{opacity:0}}@media (prefers-reduced-motion:reduce){.m,.ms{animation:none}.m{stroke-dashoffset:0}}</style>`
    : "";
  const box = `x="-10" y="-10" width="80" height="30"`;
  // partitions first, concrete on top: a partition butts against the face of a concrete wall
  const layers = ["p", "b"]
    .map((k) => `<path d="${d(kind(k), outer)}" stroke="#fff" stroke-width="${o[k]}"/><path d="${d(kind(k), inner)}" stroke="#000" stroke-width="${f(o[k] - 2 * t)}"/>`)
    .join("");
  // each wall's lines take the colour of its tone
  const paint = Object.entries(o.tones)
    .map(([tone, color]) =>
      ["p", "b"].map((k) => `<path d="${d(kind(k).filter((w) => w[2] === tone), outer)}" stroke="${color}" stroke-width="${f(o[k] + 0.03)}"/>`).join(""))
    .join("");
  const [hs, hw, hc] = o.hatch;
  const hatched = walls.filter((w) => w[3]);
  const fade = o.fade
    ? `<linearGradient id="${id}g" gradientUnits="userSpaceOnUse" x1="0" y1="${o.fade[0]}" x2="0" y2="${o.fade[1]}"><stop offset="0" stop-color="#fff" stop-opacity=".12"/><stop offset=".3" stop-color="#fff"/><stop offset=".72" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity=".12"/></linearGradient>
<mask id="${id}f" maskUnits="userSpaceOnUse" ${box}><rect ${box} fill="url(#${id}g)"/></mask>`
    : "";
  return `${style}<g${o.animate ? ' class="ms"' : ""} fill="none" opacity=".9">${marks}</g>
${fade}<g${o.fade ? ` mask="url(#${id}f)"` : ""}>
${symbols}
<pattern id="${id}h" patternUnits="userSpaceOnUse" width="${hs}" height="${hs}" patternTransform="rotate(45)"><path d="M0 0V${hs}" stroke="${hc}" stroke-width="${hw}"/></pattern>
<mask id="${id}c" maskUnits="userSpaceOnUse" ${box}><path d="${d(hatched, inner)}" fill="none" stroke="#fff" stroke-width="${f(o.b - 2 * t)}"/></mask>
<rect ${box} fill="url(#${id}h)" mask="url(#${id}c)"/>
<mask id="${id}w" maskUnits="userSpaceOnUse" ${box}><g fill="none">${layers}</g></mask>
<g fill="none" mask="url(#${id}w)">${paint}</g>
</g>`;
}

const thin = (d, t, c) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${f(t * 0.75)}"/>`;

// door: opening in the bottom wall from x to x+w, leaf swinging up
const door = (x, y, w, t, c) => thin(`M${x} ${y}V${f(y - w)}A${w} ${w} 0 0 1 ${x + w} ${y}`, t, c);

// stair: a flight of treads with its direction line
function stair(x, y, w, n, step, t, c) {
  let d = `M${x} ${y}h${w}v${f(n * step)}h${-w}z`;
  for (let i = 1; i < n; i++) d += `M${x} ${f(y + i * step)}h${w}`;
  const cx = x + w / 2, y2 = y + n * step;
  d += `M${cx} ${f(y2 - step / 2)}V${f(y + step / 2)}m${f(-w / 5)} ${f(step * 0.7)}l${f(w / 5)} ${f(-step * 0.7)}l${f(w / 5)} ${f(step * 0.7)}`;
  return thin(d, t, c);
}
const column = (x, y, s, c) => `<rect x="${f(x - s / 2)}" y="${f(y - s / 2)}" width="${s}" height="${s}" fill="${c}"/>`;

// Three treatments of the same plan. Tones, lightest first:
// far = walls in the rooms above and below, plan = the other walls on the letters' level,
// partition / concrete = the letters' own walls.
const VARIANTS = {
  // 1. hatching on the two long load-bearing walls only
  porteurs: {
    tones: { far: "#b4b2bc", plan: "#8b8994", partition: "#5a5863", concrete: "#2b2a33" },
    symbol: "#a09ea9", hatch: [0.24, 0.045, "#9c9aa6"], hatched: (tone, isLong) => isLong,
  },
  // 2. hatching inside the letters only; the rest of the plan stays very light
  lettres: {
    tones: { far: "#cfcdd5", plan: "#b9b7c1", partition: "#55535f", concrete: "#2b2a33" },
    symbol: "#c2c0c9", hatch: [0.26, 0.045, "#4a4853"], hatched: (tone) => tone === "concrete",
  },
  // 3. hatching in the rooms above and below, and the plan fades out towards the edges
  fondu: {
    tones: { far: "#8f8d98", plan: "#8f8d98", partition: "#5a5863", concrete: "#2b2a33" },
    symbol: "#a09ea9", hatch: [0.24, 0.045, "#a9a7b2"], hatched: (tone) => tone === "far", fade: true,
  },
};
// the same with the accent on the second E, and with that E and the R after it mirrored
VARIANTS["fondu-accent"] = { ...VARIANTS.fondu, accent: true };
VARIANTS["fondu-miroir"] = { ...VARIANTS.fondu, accent: true, mirror: [3, 4] };
const flip = (s) => [W - s[0], s[1], W - s[2], s[3], s[4], s[5], s[6]];

// only: highlight a single letter (the others stay plain walls of the plan)
// crop: [x, y, size] square window on the plan, drawn as an icon on a rounded background
function wordmark({ variant = "porteurs", t = 0.085, hatchScale = 1, animate = false, only = null, crop = null, left = -2, bg = "#fffdf5" } = {}) {
  seed = 3;
  const v = VARIANTS[variant];
  const total = WORD.length * W + (WORD.length - 1) * GAP;
  const x0 = left, x1 = total + 2, top = -4, bot = 9.6, dw = 1.25;
  const o = {
    b: 0.8, p: 0.46, t, id: crop ? "i" : "w", tones: v.tones, animate,
    hatch: [v.hatch[0] * hatchScale, v.hatch[1] * hatchScale, v.hatch[2]],
    fade: v.fade && (crop ? [crop[1] - 0.6, crop[1] + crop[2] + 0.6] : [top, bot]),
  };
  const at = (i) => i * (W + GAP);
  const walls = [], fills = [];
  const add = (s, ox, tone, isLong = false) => walls.push([s, ox, tone, s[6] === "b" && v.hatched(tone, isLong)]);
  const mirrored = (i) => (v.mirror || []).includes(i);
  const shape = (s, i) => (mirrored(i) ? flip(s) : s);
  const stemX = (i) => at(i) + (mirrored(i) ? W : 0); // where the letter's upright stands
  WORD.forEach(([ch, color], i) => {
    const lit = only === null || only === i;
    for (const s of L[ch === "É" ? "E" : ch]) {
      add(shape(s, i), at(i), !lit ? "plan" : s[6] === "b" ? "concrete" : "partition");
      if (lit) fills.push([shape(s, i), at(i), color]);
    }
    if (ch === "É" && v.accent) fills.push([shape(ACCENT, i), at(i), color]);
  });
  // The rest of the plan. The two long walls carry on past the word, and walls keep
  // going into the rooms above and below: the drawing is a crop of a larger building.
  const d1 = at(1) + W + 0.75, d2 = at(6) + W + 0.4;
  const diag = (xa, ya, xb, yb, yEnd) => xa + ((xb - xa) * (yEnd - ya)) / (yb - ya); // x where the line reaches yEnd
  const up = (kind, x) => kind(x, 0, x, top, "j", "o");
  const down = (kind, x) => kind(x, 6, x, bot, "j", "o");
  const acc = shape(ACCENT, 3);
  const [ax1, ay1, ax2, ay2] = [at(3) + acc[0], acc[1], at(3) + acc[2], acc[3]];
  const yUp = -2.9, yDown = 8.3; // cross partitions in the rooms above and below
  const legEnd = 6 + ((at(1) - at(0) - 4) * 3) / 2.3; // where the first R's leg, carried on, meets the next wall
  for (const s of [b(x0, 0, x1, 0, "o", "o"), b(x0, 6, d1, 6, "o", "c"), b(d1 + dw, 6, d2, 6), b(d2 + dw, 6, x1, 6, "c", "o")])
    add(s, 0, "plan", true);
  const plan = [
    p(x0, 3, at(0), 3, "o", "j"),
    p(at(0) + 4, 3, at(1), 3, "j", "j"),
    p(at(1) + 3, 3, at(1) + 3, 6, "j", "j"),
    p(at(2) + 4, 3, at(2) + 4, 6, "j", "j"),
    p(at(6) + 4, 3, at(7), 3, "j", "j"),
  ];
  const far = [
    // above
    up(b, at(0)), up(p, at(1) + 2), up(b, at(2)), up(b, stemX(4)), up(p, at(5) + 2), up(p, at(6) + 2), up(b, at(7)),
    p(at(2), yUp, stemX(4), yUp, "j", "j"),
    ...(v.accent ? [p(diag(ax1, ay1, ax2, ay2, 0), 0, diag(ax1, ay1, ax2, ay2, yUp), yUp, "j", "j")] : [up(p, at(3) + 2.6)]),
    p(at(7), -1.6, x1, -1.6, "j", "o"),
    // below: stems and the slanted walls carry on
    down(b, at(1)), down(b, stemX(3)), down(b, at(6)), down(p, at(7) + 2), down(p, at(2) + 4),
    p(at(0) + 4, 6, at(1), legEnd, "j", "j"),
    p(x0, 7.8, at(1), 7.8, "o", "j"),
    p(stemX(3), yDown, at(6), yDown, "j", "j"),
    b(at(5), 6, at(5) + diag(2, 0, 0, 6, yDown), yDown, "j", "j"),
    b(at(5) + 4, 6, at(5) + diag(2, 0, 4, 6, yDown), yDown, "j", "j"),
  ];
  for (const s of plan) add(s, 0, "plan");
  for (const s of far) add(s, 0, "far");
  // light walls first, so the letters' lines win at junctions
  const order = Object.keys(v.tones);
  walls.sort((m, n) => order.indexOf(m[2]) - order.indexOf(n[2]));
  const c = v.symbol;
  const symbols =
    door(d1, 6, dw, t, c) + door(d2, 6, dw, t, c) +
    stair(at(3) + W + 0.45, 0.4, 1.1, 9, 0.42, t, c) +
    column(at(4) + W + 1, 1.7, 0.5, c) + column(at(5) + W + 1, 1.7, 0.5, c);
  if (crop) {
    const [cx, cy, cs] = crop;
    const frame = `x="${cx}" y="${cy}" width="${cs}" height="${cs}"`;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${cx} ${cy} ${cs} ${cs}">
<clipPath id="ik"><rect ${frame} rx="${f(cs * 0.22)}"/></clipPath>
<g clip-path="url(#ik)"><rect ${frame} fill="${bg}"/>
${draw(walls, fills, symbols, o)}
</g></svg>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x0} ${top} ${x1 - x0} ${f(bot - top)}" role="img" aria-label="Reperage">
${draw(walls, fills, symbols, o)}
</svg>`;
}

// square icon: a crop of the same plan around the first R, the only letter highlighted
const icon = (variant) => wordmark({ variant, only: 0, crop: [-2.5, -1.5, 9], left: -4, t: 0.12, hatchScale: 1.5 });

const out = process.argv[2] || ".";
if (process.argv[3] === "variants") {
  for (const variant of Object.keys(VARIANTS)) {
    fs.writeFileSync(`${out}/wordmark-${variant}.svg`, wordmark({ variant }));
    fs.writeFileSync(`${out}/wordmark-${variant}-small.svg`, wordmark({ variant, t: 0.14, hatchScale: 1.6 }));
  }
} else {
  const variant = process.argv[3] || "fondu";
  fs.writeFileSync(`${out}/wordmark.svg`, wordmark({ variant }));
  fs.writeFileSync(`${out}/wordmark-small.svg`, wordmark({ variant, t: 0.14, hatchScale: 1.6 }));
  fs.writeFileSync(`${out}/wordmark-anim.svg`, wordmark({ variant, t: 0.14, hatchScale: 1.6, animate: true }));
  fs.writeFileSync(`${out}/logo.svg`, icon(variant));
}
