// Draws the radio-screen images used in README.md, one LCD dot at a time.
// Edit TECH, LINKS or the texts below, then run: node assets/generate.mjs
import { writeFileSync } from "node:fs";

const NAME = "Muhammed Furkan Yüce";
const ROLE = "Software and Unity developer";
const MORSE_TEXT = "FURKAN";
const TECH = [
  ["Languages", "C#, C, TypeScript, JavaScript, Python, PHP, SQL"],
  ["Frontend, mobile", "React, React Native, Expo, Vite, TanStack Query"],
  ["Backend, data", "ASP.NET Core, REST APIs, JWT, Entity Framework Core, PostgreSQL, SQL Server"],
  ["Games", "Unity, URP, ScriptableObjects, Input System, UniTask, DOTween, Mirror, FishNet"],
  ["DevOps, testing", "Docker, nginx, GitHub Actions, Git, xUnit, Vitest, Unity Test Framework, k6"],
];
const LINKS = [["email", "Email"], ["linkedin", "LinkedIn"]];

const DOT = 3, W = 282;
// Inverted LCD: SCREEN is the dark background, INK the lit dots.
const SCREEN = "#1A2027", INK = "#E4EEF2";

// 5x7 font, one byte per column, lowest bit at the top.
const FONT = Object.fromEntries(`
# 147F147F14|, A060|- 0808080808|. 6060|/ 2010080402
0 3E5149453E|1 427F40|2 4261514946|3 2141454B31|4 1814127F10|5 2745454539|6 3C4A494930|7 0171090503|8 3649494936|9 064949291E
A 7E1111117E|B 7F49494936|C 3E41414122|D 7F4141221C|E 7F49494941|F 7F09090901|G 3E4149497A|H 7F0808087F|I 417F41|J 2040413F01
K 7F08142241|L 7F40404040|M 7F020C027F|N 7F0408107F|O 3E4141413E|P 7F09090906|Q 3E4151215E|R 7F09192946|S 4649494931|T 01017F0101
U 3F4040403F|V 1F2040201F|W 3F4038403F|X 6314081463|Y 0708700807|Z 6151494543
a 2054545478|b 7F48444438|c 3844444420|d 384444487F|e 3854545418|f 087E090102|g 18A4A4A47C|h 7F08040478|i 447D40|j 4080847D
k 7F102844|l 417F40|m 7C04180478|n 7C08040478|o 3844444438|p FC24242418|q 18242418FC|r 7C08040408|s 4854545420|t 043F444020
u 3C4040207C|v 1C2040201C|w 3C4030403C|x 4428102844|y 1CA0A0A07C|z 4464544C44|ü 3D4040207D
`.trim().split(/[|\n]/).map((e) => [e[0], e.slice(2).match(/../g).map((h) => parseInt(h, 16)).filter((c, i, a) => c || (i && i < a.length - 1))]));

const width = (s) => [...s].reduce((w, c) => w + (c === " " ? 3 : glyph(c).length + 1), -1);
function glyph(c) { if (!FONT[c]) throw new Error(`No glyph for "${c}"`); return FONT[c]; }

// Text as a list of [x, y] dots.
function text(s, x, y) {
  const dots = [];
  for (const c of s) {
    if (c === " ") { x += 3; continue; }
    const g = glyph(c);
    g.forEach((col, i) => { for (let b = 0; b < 8; b++) if (col >> b & 1) dots.push([x + i, y + b]); });
    x += g.length + 1;
  }
  return dots;
}

// Scale2x: doubles the size and rounds the stair steps.
function double(dots, x, y) {
  const on = new Set(dots.map((d) => d.join()));
  const at = (a, b) => on.has(`${a},${b}`);
  const xs = dots.map((d) => d[0]), ys = dots.map((d) => d[1]), out = [];
  for (let j = Math.min(...ys) - 1; j <= Math.max(...ys) + 1; j++)
    for (let i = Math.min(...xs) - 1; i <= Math.max(...xs) + 1; i++) {
      const p = at(i, j), u = at(i, j - 1), r = at(i + 1, j), l = at(i - 1, j), d = at(i, j + 1);
      const q = [l === u && l !== d && u !== r ? u : p, u === r && u !== l && r !== d ? r : p,
                 d === l && d !== r && l !== u ? l : p, r === d && r !== u && d !== l ? d : p];
      q.forEach((v, k) => v && out.push([x + i * 2 + (k & 1), y + j * 2 + (k >> 1)]));
    }
  return out;
}

// Dots to a compact path of horizontal strokes.
function path(dots) {
  const rows = new Map();
  for (const [x, y] of dots) (rows.get(y) ?? rows.set(y, new Set()).get(y)).add(x);
  let d = "", px = 0, py = 0;
  for (const y of [...rows.keys()].sort((a, b) => a - b)) {
    const xs = [...rows.get(y)].sort((a, b) => a - b);
    for (let i = 0; i < xs.length;) {
      let n = 1;
      while (xs[i + n] === xs[i] + n) n++;
      const dx = xs[i] - px, dy = y - py;
      d += d ? `m${dx}${dy < 0 ? "" : " "}${dy}h${n}` : `M${xs[i]} ${y + 0.5}h${n}`;
      px = xs[i] + n; py = y; i += n;
    }
  }
  return d;
}

let seed = 7;
const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32);

function svg(w, h, label, css, body) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w * DOT}" height="${h * DOT}" role="img" aria-label="${label}">
<style>path{stroke:${INK};fill:none}.l{stroke:${SCREEN}}${css}</style>
<clipPath id="c"><rect width="${w}" height="${h}" rx="3"/></clipPath>
<g clip-path="url(#c)" shape-rendering="crispEdges"><rect width="${w}" height="${h}" fill="${SCREEN}"/>
${body}
</g></svg>\n`;
}
const p = (dots, attrs = "") => `<path${attrs} d="${path(dots)}"/>`;
const rect = (x, y, w, h, attrs = "") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${INK}"${attrs}/>`;

function banner() {
  const CODE = { F: "..-.", U: "..-", R: ".-.", K: "-.-", A: ".-", N: "-.", E: ".", I: "..", L: ".-..", M: "--", O: "---", S: "...", T: "-", Y: "-.--" };
  const key = [];
  [...MORSE_TEXT].forEach((c, i) => {
    if (i) key.push(0, 0, 0);
    [...CODE[c]].forEach((s, j) => { if (j) key.push(0); key.push(...(s === "." ? [1] : [1, 1, 1])); });
  });
  key.push(0, 0, 0, 0, 0, 0, 0);

  const N = key.length, STEP = 0.16, SPEC_Y = 50, SPEC_H = 24, FALL_Y = SPEC_Y + SPEC_H + 2, FALL_H = 42, H = FALL_Y + FALL_H;
  const MAIN = 199, loop = (N * STEP).toFixed(2);
  const bump = (x, c, w) => Math.exp(-(((x - c) / w) ** 2));
  // Signal strength for every time step and column. It repeats after N steps.
  const level = Array.from({ length: N }, (_, t) => {
    const a = (2 * Math.PI * t) / N;
    return Array.from({ length: W / 2 }, (_, i) => {
      const x = i * 2;
      return 0.1 + 0.13 * rnd()
        + (key[t] ? 0.85 : 0) * bump(x, MAIN, 2.6)
        + (0.3 + 0.12 * Math.sin(3 * a)) * bump(x, 62 + 5 * Math.sin(a), 9)
        + 0.3 * bump(x, 118, 1.6)
        + (Math.sin(2 * a + 1) > 0.2 ? 0.36 : 0) * bump(x, 252, 5);
    });
  });
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

  // One vertical stroke per bar; the frames sit below each other like a film strip.
  const spec = level.map((row, t) => `M-1.5 ${SPEC_Y + SPEC_H + t * 40}` + row.map((v, i) => {
    const h = Math.max(1, Math.min(SPEC_H, Math.round(v * SPEC_H)));
    const back = i ? Math.max(1, Math.min(SPEC_H, Math.round(row[i - 1] * SPEC_H))) : 0;
    return `m2 ${back}v-${h}`;
  }).join("")).join("");
  const fall = [];
  for (let h = -(FALL_H - 1); h < N; h++) {
    const row = level[(h + N) % N];
    for (let x = 0; x < W; x++) {
      const v = (row[x >> 1] - 0.15) * 1.4;
      if (v > (BAYER[(((h % 4) + 4) % 4) * 4 + (x % 4)] + 1.5) / 17) fall.push([x, FALL_Y - h]);
    }
  }

  const name = double(text(NAME, 0, 0), 8, 16);
  const GROUPS = 8, parts = Array.from({ length: GROUPS }, () => []);
  name.forEach((d) => parts[Math.floor(rnd() * GROUPS)].push(d));

  const css = `.s{animation:s ${loop}s steps(${N}) infinite}.f{animation:f ${loop}s steps(${N}) infinite}`
    + `.n{animation:n .01s steps(1) backwards}.m{animation:m 1.5s steps(48) backwards}`
    + parts.map((_, i) => `.n${i}{animation-delay:${(0.5 + i * 0.14).toFixed(2)}s}`).join("")
    + `@keyframes s{to{transform:translateY(${-N * 40}px)}}@keyframes f{to{transform:translateY(${N}px)}}`
    + `@keyframes n{from{opacity:0}}@keyframes m{from{transform:translateX(${-MAIN}px)}}`
    + `@media(prefers-reduced-motion:reduce){*{animation:none!important}}`;

  const marker = [];
  for (let i = 0; i < 4; i++) for (let k = -i; k <= i + 1; k++) marker.push([MAIN + k, SPEC_Y - 2 - i]);

  const bx = W - 26;
  const body = [
    p([...text("144.050 MHz", 8, 3), ...text("CW", 80, 3)]),
    rect(bx, 3, 16, 7) + `<rect x="${bx + 1}" y="4" width="14" height="5" fill="${SCREEN}"/>` + rect(bx + 2, 5, 9, 3) + rect(bx + 16, 5, 2, 3),
    ...parts.map((d, i) => p(d, ` class="n n${i}"`)),
    p(text(ROLE, 8, 36)),
    `<clipPath id="a"><rect y="${SPEC_Y}" width="${W}" height="${SPEC_H}"/></clipPath><clipPath id="b"><rect y="${FALL_Y}" width="${W}" height="${FALL_H}"/></clipPath>`,
    `<g clip-path="url(#a)"><path class="s" d="${spec}"/></g>`,
    rect(0, FALL_Y - 2, W, 1),
    `<g clip-path="url(#b)">${p(fall, ' class="f"')}</g>`,
    `<g class="m">${p(marker)}</g>`,
  ].join("\n");
  return svg(W, H, `${NAME}, ${ROLE}. A radio screen receiving ${MORSE_TEXT} in Morse code.`, css, body);
}

function tech() {
  const X = 100, MAX = W - X - 7, LINE = 10, DWELL = 2;
  let y = 17;
  const rows = TECH.map(([label, list]) => {
    const lines = [""];
    for (const item of list.split(", ").map((s, i, a) => s + (i < a.length - 1 ? "," : ""))) {
      const next = lines.at(-1) ? `${lines.at(-1)} ${item}` : item;
      if (width(next) <= MAX) lines[lines.length - 1] = next; else lines.push(item);
    }
    const h = lines.length * LINE + 5, top = y;
    y += h;
    return { top, h, dots: [...text(label, 8, top + 4), ...lines.flatMap((l, i) => text(l, X, top + 4 + i * LINE))] };
  });
  const total = rows.length * DWELL, share = 100 / rows.length;
  const css = `.r{opacity:0;animation:r ${total}s steps(1) infinite}`
    + rows.map((_, i) => `.r${i}{animation-delay:${i * DWELL}s}`).join("")
    + `@keyframes r{0%{opacity:1}${share}%,to{opacity:0}}`
    + `@media(prefers-reduced-motion:reduce){.r{animation:none}}`;
  const body = [
    p(text("Technologies I use", 8, 4)),
    rect(0, 14, W, 1),
    ...rows.map((r) => p(r.dots)),
    ...rows.map((r, i) => `<g class="r r${i}">${rect(3, r.top, W - 6, r.h)}${p(r.dots, ' class="l"')}</g>`),
  ].join("\n");
  return svg(W, y + 4, "Technologies I use. " + TECH.map(([a, b]) => `${a}: ${b}`).join(". ") + ".", css, body);
}

const button = (label) => svg(width(label) + 16, 15, label, "", p(text(label, 8, 4)));

const out = (f, s) => { writeFileSync(new URL(f, import.meta.url), s); console.log(f, (s.length / 1024).toFixed(1) + " KB"); };
out("banner.svg", banner());
out("tech.svg", tech());
for (const [f, label] of LINKS) out(`${f}.svg`, button(label));
