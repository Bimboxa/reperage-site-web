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

// o.b / o.p: wall thickness per kind, o.t: line thickness, o.hatch: [spacing, line width]
function draw(walls, fills, o) {
  const { t, id } = o;
  const outer = (T) => ({ c: T / 2, j: 0, f: 0, o: 0 });
  const inner = (T) => ({ c: T / 2 - t, j: 0, f: -t, o: 0.05 });
  const fillExt = (T) => ({ c: T / 2 - t / 2, j: 0, f: -t / 2, o: 0 });
  const d = (kind, ext) => walls.filter(([s]) => s[6] === kind).map(([s, ox]) => seg(s, ox, ext(o[kind]))).join("");
  const marks = fills
    .map(([s, ox, color]) => `<path d="${seg(s, ox, fillExt(o[s[6]]), 0.06)}" stroke="${HL[color]}" stroke-width="${f(o[s[6]] - t)}"/>`)
    .join("");
  const box = `x="-10" y="-10" width="80" height="30"`;
  // partitions first, concrete on top: a partition butts against the face of a concrete wall
  const layers = ["p", "b"]
    .map((k) => `<path d="${d(k, outer)}" stroke="#fff" stroke-width="${o[k]}"/><path d="${d(k, inner)}" stroke="#000" stroke-width="${f(o[k] - 2 * t)}"/>`)
    .join("");
  const [hs, hw] = o.hatch;
  return `<g fill="none" opacity=".9">${marks}</g>
<pattern id="${id}h" patternUnits="userSpaceOnUse" width="${hs}" height="${hs}" patternTransform="rotate(45)"><path d="M0 0V${hs}" stroke="${INK}" stroke-width="${hw}"/></pattern>
<mask id="${id}c" maskUnits="userSpaceOnUse" ${box}><path d="${d("b", inner)}" fill="none" stroke="#fff" stroke-width="${f(o.b - 2 * t)}"/></mask>
<rect ${box} fill="url(#${id}h)" mask="url(#${id}c)"/>
<mask id="${id}w" maskUnits="userSpaceOnUse" ${box}><g fill="none">${layers}</g></mask>
<rect ${box} fill="${INK}" mask="url(#${id}w)"/>`;
}

const thin = (d, t, extra = "") => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${f(t * 0.75)}"${extra}/>`;

// door: opening in the bottom wall from x to x+w, leaf swinging up
const door = (x, y, w, t) => thin(`M${x} ${y}V${f(y - w)}A${w} ${w} 0 0 1 ${x + w} ${y}`, t);

// stair: a flight of treads with its direction line
function stair(x, y, w, n, step, t) {
  let d = `M${x} ${y}h${w}v${f(n * step)}h${-w}z`;
  for (let i = 1; i < n; i++) d += `M${x} ${f(y + i * step)}h${w}`;
  const cx = x + w / 2, y2 = y + n * step;
  d += `M${cx} ${f(y2 - step / 2)}V${f(y + step / 2)}m${f(-w / 5)} ${f(step * 0.7)}l${f(w / 5)} ${f(-step * 0.7)}l${f(w / 5)} ${f(step * 0.7)}`;
  return thin(d, t);
}
const column = (x, y, s) => `<rect x="${f(x - s / 2)}" y="${f(y - s / 2)}" width="${s}" height="${s}" fill="${INK}"/>`;

function wordmark({ t = 0.085, hatch = [0.2, 0.05] } = {}) {
  seed = 3;
  const o = { b: 0.8, p: 0.46, t, hatch, id: "w" };
  const total = WORD.length * W + (WORD.length - 1) * GAP;
  const at = (i) => i * (W + GAP);
  const walls = [], fills = [];
  WORD.forEach(([ch, color], i) => {
    const strokes = L[ch === "É" ? "E" : ch];
    for (const s of strokes) {
      walls.push([s, at(i)]);
      fills.push([s, at(i), color]);
    }
    if (ch === "É") fills.push([ACCENT, at(i), color]);
  });
  // The rest of the plan. The two long walls carry on past the word, and walls keep
  // going into the rooms above and below: the drawing is a crop of a larger building.
  const x0 = -2, x1 = total + 2, top = -2.6, bot = 7.9, dw = 1.25;
  const d1 = at(1) + W + 0.75, d2 = at(6) + W + 0.4;
  const diag = (xa, ya, xb, yb, yEnd) => xa + ((xb - xa) * (yEnd - ya)) / (yb - ya); // x where the line reaches yEnd
  const up = (kind, x) => kind(x, 0, x, top, "j", "o");
  const down = (kind, x) => kind(x, 6, x, bot, "j", "o");
  const [ax1, ay1, ax2, ay2] = [at(3) + ACCENT[0], ACCENT[1], at(3) + ACCENT[2], ACCENT[3]];
  const rest = [
    b(x0, 0, x1, 0, "o", "o"),
    b(x0, 6, d1, 6, "o", "c"), b(d1 + dw, 6, d2, 6), b(d2 + dw, 6, x1, 6, "c", "o"),
    // rooms on the letters' level
    p(x0, 3, at(0), 3, "o", "j"),
    p(at(0) + 4, 3, at(1), 3, "j", "j"),
    p(at(1) + 3, 3, at(1) + 3, 6, "j", "j"),
    p(at(2) + 4, 3, at(2) + 4, bot, "j", "o"),
    p(at(6) + 4, 3, at(7), 3, "j", "j"),
    // above
    up(b, at(0)), up(p, at(1) + 2), up(b, at(2)), up(b, at(4)), up(p, at(5) + 2), up(p, at(6) + 2), up(b, at(7)),
    p(diag(ax1, ay1, ax2, ay2, 0), 0, diag(ax1, ay1, ax2, ay2, top), top, "j", "o"),
    // below: stems and the slanted walls carry on
    down(b, at(1)), down(b, at(3)), down(b, at(6)), down(p, at(7) + 2),
    p(at(0) + 4, 6, diag(1.7, 3, 4, 6, bot), bot, "j", "o"),
    b(at(5), 6, at(5) + diag(2, 0, 0, 6, bot), bot, "j", "o"),
    b(at(5) + 4, 6, at(5) + diag(2, 0, 4, 6, bot), bot, "j", "o"),
  ];
  for (const s of rest) walls.push([s, 0]);
  const symbols =
    door(d1, 6, dw, t) + door(d2, 6, dw, t) +
    stair(at(3) + W + 0.45, 0.4, 1.1, 9, 0.42, t) +
    column(at(4) + W + 1, 1.7, 0.5) + column(at(5) + W + 1, 1.7, 0.5);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x0} ${top} ${x1 - x0} ${f(bot - top)}" role="img" aria-label="Reperage">
${symbols}
${draw(walls, fills, o)}
</svg>`;
}

// square icon: the R alone, one sample of the trace (its leg is the "ramp")
function icon({ bg = "#fffdf5", radius = 5.2 } = {}) {
  seed = 11;
  const o = { b: 1.05, p: 0.62, t: 0.13, hatch: [0.3, 0.075], id: "i" };
  const R = L.R.map((s, i) => (i === 4 ? p(1.7, 3, 4, 6.35, "j", "f") : s));
  const walls = R.map((s) => [s, 0]);
  // the pink leg goes down first, so the yellow bar covers its upper end
  const fills = [[R[4], 0, "pink"], ...R.slice(0, 4).map((s) => [s, 0, "yellow"])];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
<rect width="24" height="24" rx="${radius}" fill="${bg}"/>
<g transform="translate(7.3 4.7) scale(2.3)">
${draw(walls, fills, o)}
</g></svg>`;
}

const out = process.argv[2] || ".";
fs.writeFileSync(`${out}/wordmark.svg`, wordmark());
fs.writeFileSync(`${out}/wordmark-small.svg`, wordmark({ t: 0.15, hatch: [0.36, 0.1] }));
fs.writeFileSync(`${out}/logo.svg`, icon());
