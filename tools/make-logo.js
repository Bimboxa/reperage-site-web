// Generates the Reperage wordmark and icon as SVG: plan walls + highlighter strokes.
const fs = require("fs");
const INK = "#17161b";
const HL = { yellow: "#ffea2e", pink: "#ff69aa", green: "#48e080", orange: "#ffa032", blue: "#5cc8ff" };
const W = 4, H = 6, GAP = 2;

// strokes per letter, in a 4 x 6 box (y down). Diagonals are the "ramps".
const L = {
  R: [[0, 6, 0, 0], [0, 0, 4, 0], [4, 0, 4, 3], [4, 3, 0, 3], [1.7, 3, 4, 6]],
  E: [[0, 0, 0, 6], [0, 0, 4, 0], [0, 3, 3, 3], [0, 6, 4, 6]],
  P: [[0, 6, 0, 0], [0, 0, 4, 0], [4, 0, 4, 3], [4, 3, 0, 3]],
  A: [[0, 6, 2, 0], [2, 0, 4, 6], [0.95, 3.3, 3.05, 3.3]],
  G: [[4, 0, 0, 0], [0, 0, 0, 6], [0, 6, 4, 6], [4, 6, 4, 3], [4, 3, 2, 3]],
};
const ACCENT = [1.5, -0.75, 3.1, -1.75];
const WORD = [["R", "yellow"], ["E", "pink"], ["P", "green"], ["É", "orange"], ["R", "blue"], ["A", "yellow"], ["G", "pink"], ["E", "green"]];

let seed = 3;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5);
const f = (n) => +n.toFixed(2);

function hl([x1, y1, x2, y2], ox, color, wHl, over = 0.38) {
  const len = Math.hypot(x2 - x1, y2 - y1);
  const ux = (x2 - x1) / len, uy = (y2 - y1) / len;
  const j = () => rnd() * 0.12;
  const a = [x1 - ux * over + j() * uy, y1 - uy * over + j() * ux];
  const b = [x2 + ux * over + j() * uy, y2 + uy * over + j() * ux];
  return `<path d="M${f(ox + a[0])} ${f(a[1])}L${f(ox + b[0])} ${f(b[1])}" stroke="${HL[color]}" stroke-width="${wHl}"/>`;
}
const wall = ([x1, y1, x2, y2], ox) => `M${f(ox + x1)} ${f(y1)}L${f(ox + x2)} ${f(y2)}`;

function letter(ch, color, ox, o) {
  const base = ch === "É" ? L.E : L[ch];
  const strokes = ch === "É" ? [...base, ACCENT] : base;
  return {
    marks: strokes.map((s) => hl(s, ox, color, o.wHl)).join(""),
    walls: strokes.map((s) => wall(s, ox)).join(""),
  };
}

// door: opening in a horizontal wall at y, from x to x+w, leaf swinging to dir (+1 down / -1 up)
function door(x, y, w, dir) {
  return `<path d="M${x} ${y}L${x} ${f(y + dir * w)}A${w} ${w} 0 0 ${dir > 0 ? 0 : 1} ${x + w} ${y}" fill="none" stroke="${INK}" stroke-width=".09" opacity=".6"/>`;
}

function wordmark(o = {}) {
  o = { wWall: 0.36, wHl: 1.3, variant: "A", pad: 0.3, ...o };
  seed = 3;
  const total = WORD.length * W + (WORD.length - 1) * GAP;
  let marks = "", walls = "", extra = "";
  WORD.forEach(([ch, color], i) => {
    const r = letter(ch, color, i * (W + GAP), o);
    marks += r.marks; walls += r.walls;
  });
  if (o.variant === "A") {
    // building envelope: the letters are partitions of one long plan, with two door openings
    const d1 = 1 * (W + GAP) + W + 0.4, d2 = 5 * (W + GAP) + W + 0.4, dw = 1.2;
    walls += `M-1.2 0H${total + 1.2}M-1.2 6H${d1}M${d1 + dw} 6H${d2}M${d2 + dw} 6H${total + 1.2}`;
    extra += door(d1, 6, dw, -1) + door(d2, 6, dw, -1);
  } else if (o.variant === "B") {
    walls += `M-1.2 6H${total + 1.2}`;
  }
  const top = -2.5, bottom = H + 0.9;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-1.2 - o.pad} ${top} ${total + 2.4 + 2 * o.pad} ${bottom - top}" role="img" aria-label="Reperage">
<g fill="none" stroke-linecap="butt" opacity=".82" style="mix-blend-mode:multiply">${marks}</g>
${extra}<path d="${walls}" fill="none" stroke="${INK}" stroke-width="${o.wWall}" stroke-linecap="square" stroke-linejoin="miter"/>
</svg>`;
}

// square icon: the R alone, one sample of the trace (the leg is the "ramp")
function icon({ bg = "#fffdf5", radius = 5.2 } = {}) {
  seed = 11;
  const o = { wHl: 1.7 };
  const r = letter("R", "yellow", 0, o);
  const marks = L.R.slice(0, 4).map((s) => hl(s, 0, "yellow", o.wHl)).join("") + hl(L.R[4], 0, "pink", o.wHl);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
<rect width="24" height="24" rx="${radius}" fill="${bg}"/>
<g transform="translate(7.3 4.95) scale(2.35)">
<g fill="none" stroke-linecap="butt" opacity=".9">${marks}</g>
<path d="${r.walls}" fill="none" stroke="${INK}" stroke-width=".6" stroke-linecap="square"/>
</g></svg>`;
}

const out = process.argv[2] || ".";
fs.writeFileSync(`${out}/wordmark.svg`, wordmark({ variant: "A" }));
fs.writeFileSync(`${out}/logo.svg`, icon());
