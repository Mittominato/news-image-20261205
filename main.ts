// news-image-20261205 — "The World in One Picture"
// Sums up the world news of SATURDAY 5 DECEMBER 2026 in one 1024x1024 PNG.
// Drawn entirely in code: own PNG encoder, own 5x7 bitmap font, own vector
// scenes. Node stdlib only (node:zlib, node:fs, node:path, node:url).
// No network, no clock, no randomness: two runs write identical bytes.
//
// Stories (all first reported in the overnight 5 Dec 2026 editions):
//  1. Lebanon — grenade and gunfire wound three soldiers on Beirut's
//     airport road, near a Hezbollah protest (Al Jazeera, 5 Dec)
//  2. Bitcoin — falls below $50,000 for the first time since August 2024,
//     down ~7-8% in a day on AI/cryptography fears (Wall Street Journal)
//  3. Chess — World Championship Game 9 in Geneva ends in a 41-move draw;
//     Sindarov still leads Gukesh 5.5-3.5 (Chess.com / The Hindu, 5 Dec)
//  4. Germany/Ukraine — Germany summons Russia's ambassador after a drone
//     strike damages the German embassy in Kyiv; 25 killed (5 Dec reports)
//  5. Sport/India — Gagan Narang becomes Indian Olympic Association
//     president unopposed, for a four-year term (5 Dec 2026)
//  6. Aid — UN appeals for $2.8bn to tackle hunger in the Horn of Africa
//     (5 Dec 2026)
// Footer note: 5 Dec is also World Soil Day and International Volunteer Day.
import { deflateSync } from "node:zlib";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

// ---------- CRC32 for PNG chunks ----------
const CRC: number[] = [];
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? (0xedb88320 ^ (c >>> 1)) >>> 0 : c >>> 1;
  CRC.push(c >>> 0);
}

function crc32(data: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < data.length; i++) c = CRC[(c ^ data[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Buffer): Buffer {
  const head = Buffer.alloc(4);
  head.writeUInt32BE(data.length, 0);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const tail = Buffer.alloc(4);
  tail.writeUInt32BE(crc32(body), 0);
  return Buffer.concat([head, body, tail]);
}

function pngEncode(w: number, h: number, rgb: Buffer): Buffer {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type 2 (RGB)
  ihdr[10] = 0; // compression
  ihdr[11] = 0; // filter
  ihdr[12] = 0; // interlace
  const raw = Buffer.alloc(h * (1 + w * 3));
  for (let y = 0; y < h; y++) {
    raw[y * (1 + w * 3)] = 0; // no filter
    rgb.copy(raw, y * (1 + w * 3) + 1, y * w * 3, (y + 1) * w * 3);
  }
  const idat = deflateSync(raw, { level: 9 });
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  return Buffer.concat([sig, chunk("IHDR", ihdr), chunk("IDAT", idat), chunk("IEND", Buffer.alloc(0))]);
}

// ---------- Canvas ----------
const W = 1024;
const H = 1024;
const canvas = Buffer.alloc(W * H * 3);

type RGB = [number, number, number];
const INK: RGB = [24, 24, 24];
const PAPER: RGB = [246, 241, 228];
const RED: RGB = [176, 32, 26];
const NAVY: RGB = [22, 42, 82];
const GOLD: RGB = [178, 134, 42];
const TEAL: RGB = [16, 90, 94];
const GREY: RGB = [118, 114, 102];
const WHITE: RGB = [255, 255, 255];
const CREAM: RGB = [234, 226, 202];
const GREEN: RGB = [34, 110, 60];
const AMBER: RGB = [214, 138, 24];

function setPixel(x: number, y: number, c: RGB): void {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 3;
  canvas[i] = c[0];
  canvas[i + 1] = c[1];
  canvas[i + 2] = c[2];
}

function rect(x: number, y: number, w: number, h: number, c: RGB): void {
  const x0 = Math.max(0, Math.floor(x));
  const y0 = Math.max(0, Math.floor(y));
  const x1 = Math.min(W, Math.ceil(x + w));
  const y1 = Math.min(H, Math.ceil(y + h));
  for (let yy = y0; yy < y1; yy++)
    for (let xx = x0; xx < x1; xx++) setPixel(xx, yy, c);
}

function frame(x: number, y: number, w: number, h: number, c: RGB, t = 2): void {
  rect(x, y, w, t, c);
  rect(x, y + h - t, w, t, c);
  rect(x, y, t, h, c);
  rect(x + w - t, y, t, h, c);
}

function hline(x0: number, x1: number, y: number, c: RGB, t = 1): void {
  for (let k = 0; k < t; k++) for (let x = x0; x <= x1; x++) setPixel(x, y + k, c);
}

function vline(x: number, y0: number, y1: number, c: RGB, t = 1): void {
  for (let k = 0; k < t; k++) for (let y = y0; y <= y1; y++) setPixel(x + k, y, c);
}

// Bresenham line with a square brush of side t.
function seg(x0: number, y0: number, x1: number, y1: number, c: RGB, t = 1): void {
  const dx = Math.abs(x1 - x0);
  const dy = Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let err = dx - dy;
  let x = x0;
  let y = y0;
  for (;;) {
    rect(x - Math.floor(t / 2), y - Math.floor(t / 2), t, t, c);
    if (x === x1 && y === y1) break;
    const e2 = 2 * err;
    if (e2 > -dy) {
      err -= dy;
      x += sx;
    }
    if (e2 < dx) {
      err += dx;
      y += sy;
    }
  }
}

function disc(cx: number, cy: number, r: number, c: RGB): void {
  for (let y = -r; y <= r; y++)
    for (let x = -r; x <= r; x++)
      if (x * x + y * y <= r * r) setPixel(cx + x, cy + y, c);
}

function ring(cx: number, cy: number, r: number, c: RGB, t = 2): void {
  for (let a = 0; a < 360; a++) {
    const rad = (a * Math.PI) / 180;
    const x = Math.round(cx + r * Math.cos(rad));
    const y = Math.round(cy + r * Math.sin(rad));
    rect(x - Math.floor(t / 2), y - Math.floor(t / 2), t, t, c);
  }
}

// Filled triangle, scanline fill.
function tri(x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, c: RGB): void {
  const lo = Math.min(y0, y1, y2);
  const hi = Math.max(y0, y1, y2);
  const edges: [number, number, number, number][] = [
    [x0, y0, x1, y1],
    [x1, y1, x2, y2],
    [x2, y2, x0, y0],
  ];
  for (let y = lo; y <= hi; y++) {
    const xs: number[] = [];
    for (const [ax, ay, bx, by] of edges) {
      if ((ay <= y && by > y) || (by <= y && ay > y)) xs.push(ax + ((y - ay) * (bx - ax)) / (by - ay));
    }
    if (xs.length >= 2) {
      const a = Math.min(...xs);
      const b = Math.max(...xs);
      for (let x = Math.ceil(a); x <= Math.floor(b); x++) setPixel(x, y, c);
    }
  }
}

// ---------- 5x7 bitmap font ----------
// Glyphs are 7 rows of 5 cells; "#" is ink, "." is blank.
const GLYPHS: Record<string, string[]> = {
  A: [".###.", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
  B: ["####.", "#...#", "#...#", "####.", "#...#", "#...#", "####."],
  C: [".####", "#....", "#....", "#....", "#....", "#....", ".####"],
  D: ["###..", "#..#.", "#...#", "#...#", "#...#", "#..#.", "###.."],
  E: ["#####", "#....", "#....", "####.", "#....", "#....", "#####"],
  F: ["#####", "#....", "#....", "####.", "#....", "#....", "#...."],
  G: [".####", "#....", "#....", "#.###", "#...#", "#...#", ".###."],
  H: ["#...#", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
  I: [".###.", "..#..", "..#..", "..#..", "..#..", "..#..", ".###."],
  J: ["..###", "...#.", "...#.", "...#.", "...#.", "#..#.", ".##.."],
  K: ["#...#", "#..#.", "#.#..", "##...", "#.#..", "#..#.", "#...#"],
  L: ["#....", "#....", "#....", "#....", "#....", "#....", "#####"],
  M: ["#...#", "##.##", "#.#.#", "#.#.#", "#...#", "#...#", "#...#"],
  N: ["#...#", "#.#.#", "##..#", "#.#.#", "#..##", "#...#", "#...#"],
  O: [".###.", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
  P: ["####.", "#...#", "#...#", "####.", "#....", "#....", "#...."],
  Q: [".###.", "#...#", "#...#", "#...#", "#.#.#", "#..#.", ".##.#"],
  R: ["####.", "#...#", "#...#", "####.", "#.#..", "#..#.", "#...#"],
  S: [".####", "#....", "#....", ".###.", "....#", "....#", "####."],
  T: ["#####", "..#..", "..#..", "..#..", "..#..", "..#..", "..#.."],
  U: ["#...#", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
  V: ["#...#", "#...#", "#...#", "#...#", "#...#", ".#.#.", "..#.."],
  W: ["#...#", "#...#", "#...#", "#.#.#", "#.#.#", "#.#.#", ".#.#."],
  X: ["#...#", ".#.#.", "..#..", "..#..", "..#..", ".#.#.", "#...#"],
  Y: ["#...#", "#...#", ".#.#.", "..#..", "..#..", "..#..", "..#.."],
  Z: ["#####", "....#", "...#.", "..#..", ".#...", "#....", "#####"],
  "0": [".###.", "#...#", "#..##", "#.#.#", "##..#", "#...#", ".###."],
  "1": ["..#..", ".##..", "..#..", "..#..", "..#..", "..#..", ".###."],
  "2": [".###.", "#...#", "....#", "...#.", "..#..", ".#...", "#####"],
  "3": ["####.", "....#", "....#", ".###.", "....#", "....#", "####."],
  "4": ["...#.", "..##.", ".#.#.", "#..#.", "#####", "...#.", "...#."],
  "5": ["#####", "#....", "####.", "....#", "....#", "#...#", ".###."],
  "6": [".###.", "#....", "#....", "####.", "#...#", "#...#", ".###."],
  "7": ["#####", "....#", "...#.", "..#..", ".#...", ".#...", ".#..."],
  "8": [".###.", "#...#", "#...#", ".###.", "#...#", "#...#", ".###."],
  "9": [".###.", "#...#", "#...#", ".####", "....#", "....#", ".###."],
  " ": [".....", ".....", ".....", ".....", ".....", ".....", "....."],
  ".": [".....", ".....", ".....", ".....", ".....", ".##..", ".##.."],
  ",": [".....", ".....", ".....", ".....", ".##..", ".##..", ".#..."],
  ":": [".....", ".##..", ".##..", ".....", ".##..", ".##..", "....."],
  ";": [".....", ".##..", ".##..", ".....", ".##..", ".##..", ".#..."],
  "!": ["..#..", "..#..", "..#..", "..#..", "..#..", ".....", "..#.."],
  "?": [".###.", "#...#", "....#", "...#.", "..#..", ".....", "..#.."],
  "'": ["..#..", "..#..", ".#...", ".....", ".....", ".....", "....."],
  '"': [".#.#.", ".#.#.", ".#.#.", ".....", ".....", ".....", "....."],
  "-": [".....", ".....", ".....", "#####", ".....", ".....", "....."],
  "(": ["...#.", "..#..", ".#...", ".#...", ".#...", "..#..", "...#."],
  ")": [".#...", "..#..", "...#.", "...#.", "...#.", "..#..", ".#..."],
  "/": ["....#", "...#.", "...#.", "..#..", ".#...", ".#...", "#...."],
  "%": ["##..#", "##.#.", "...#.", "..#..", ".#...", "#.#.#", "#.###"],
  "+": [".....", "..#..", "..#..", "#####", "..#..", "..#..", "....."],
  "=": [".....", ".....", "#####", ".....", "#####", ".....", "....."],
  "&": [".###.", "#...#", "#...#", ".#...", "#.#.#", "#..#.", ".##.#"],
  "*": [".....", "#.#.#", ".###.", "#####", ".###.", "#.#.#", "....."],
  _: [".....", ".....", ".....", ".....", ".....", ".....", "#####"],
  "·": [".....", ".....", ".....", ".##..", ".##..", ".....", "....."],
  "$": ["..#..", ".####", "#.#..", ".#...", ".###.", "..#.#", "####.", "..#.."],
  "<": ["....#", "...#.", "..#..", ".#...", "..#..", "...#.", "....#"],
  ">": ["#....", ".#...", "..#..", "...#.", "..#..", ".#...", "#...."],
};

function textW(s: string, scale: number): number {
  return s.length * 6 * scale - scale;
}

function drawText(x: number, y: number, s: string, scale: number, c: RGB): void {
  const up = s.toUpperCase();
  let cx = x;
  for (const ch of up) {
    const g = GLYPHS[ch] ?? GLYPHS["?"];
    for (let r = 0; r < 7; r++)
      for (let col = 0; col < 5; col++)
        if (g[r][col] === "#") rect(cx + col * scale, y + r * scale, scale, scale, c);
    cx += 6 * scale;
  }
}

function drawCentred(cx: number, y: number, s: string, scale: number, c: RGB): void {
  drawText(cx - Math.floor(textW(s, scale) / 2), y, s, scale, c);
}

// Greedy word wrap; returns the lines that fit maxW at the given scale.
function wrapText(s: string, maxW: number, scale: number): string[] {
  const words = s.split(" ");
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    const test = cur ? cur + " " + w : w;
    if (textW(test, scale) <= maxW) {
      cur = test;
    } else {
      if (cur) lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}

function drawPara(x: number, y: number, s: string, maxW: number, scale: number, c: RGB, lh?: number): number {
  const lines = wrapText(s, maxW, scale);
  const step = lh ?? 9 * scale;
  lines.forEach((ln, i) => drawText(x, y + i * step, ln, scale, c));
  return y + lines.length * step;
}

// ---------- Panel chrome ----------
function panel(x: number, y: number, w: number, h: number): void {
  rect(x, y, w, h, WHITE);
  frame(x, y, w, h, INK, 2);
}

function kicker(x: number, y: number, s: string, c: RGB): void {
  drawText(x, y, s, 2, c);
  hline(x, x + textW(s, 2), y + 17, c, 2);
}

function head(x: number, y: number, s: string, scale: number, c: RGB): void {
  drawText(x, y, s, scale, c);
}

// ---------- Scene 1: Bitcoin — coin sliding down a cliff chart ----------
// Dark navy panel: a gold coin with a B, tumbling down a jagged red chart.
function sceneBitcoin(x: number, y: number, w: number, h: number): void {
  rect(x, y, w, h, NAVY);
  // faint grid
  for (let gx = 20; gx < w; gx += 40) vline(x + gx, y + 6, y + h - 6, [34, 56, 100], 1);
  for (let gy = 18; gy < h; gy += 30) hline(x + 6, x + w - 6, y + gy, [34, 56, 100], 1);
  // chart: high left, plunging right
  const pts: [number, number][] = [
    [8, 34], [64, 28], [120, 44], [176, 40], [232, 66], [288, 60],
    [344, 92], [400, 118], [456, 132], [512, 158],
  ];
  for (let i = 0; i < pts.length - 1; i++) {
    seg(x + pts[i][0], y + pts[i][1], x + pts[i + 1][0], y + pts[i + 1][1], RED, 4);
  }
  // coin rolling down the slope near the end
  const cx = x + 452;
  const cy = y + 118;
  disc(cx, cy, 34, GOLD);
  ring(cx, cy, 34, [120, 88, 20], 3);
  ring(cx, cy, 26, [120, 88, 20], 2);
  drawText(cx - 12, cy - 14, "B", 4, NAVY);
  // big down arrow at the right edge
  seg(x + w - 26, y + 20, x + w - 26, y + 78, RED, 5);
  seg(x + w - 26, y + 78, x + w - 44, y + 58, RED, 5);
  seg(x + w - 26, y + 78, x + w - 8, y + 58, RED, 5);
  drawText(x + 12, y + h - 22, "BELOW $50,000 - FIRST TIME SINCE AUG 2024", 2, WHITE);
  drawText(x + 12, y + 8, "DOWN 7-8% IN A DAY", 2, [255, 190, 170]);
}

// ---------- Scene 2: Lebanon — airport road, blast burst, patrol ----------
// Dusk sky, a road with dashed centre line, a starburst blast and three
// helmeted soldiers in silhouette.
function sceneLebanon(x: number, y: number, w: number, h: number): void {
  rect(x, y, w, h, [52, 34, 44]);
  // sky band and sun
  rect(x, y, w, 34, [96, 58, 48]);
  disc(x + w - 40, y + 18, 12, [240, 180, 110]);
  // road
  rect(x, y + 52, w, h - 52, [40, 40, 40]);
  for (let dx = 6; dx < w; dx += 30) rect(x + dx, y + 52 + Math.floor((h - 52) / 2), 16, 4, [220, 200, 120]);
  // blast starburst on the road
  const bx = x + Math.floor(w * 0.62);
  const by = y + 52 + Math.floor((h - 52) / 2);
  for (let a = 0; a < 360; a += 22) {
    const rad = (a * Math.PI) / 180;
    const len = a % 44 === 0 ? 28 : 16;
    seg(bx, by, Math.round(bx + len * Math.cos(rad)), Math.round(by + len * Math.sin(rad)), AMBER, 4);
  }
  disc(bx, by, 12, [255, 220, 90]);
  // three soldiers, helmets and rifles, walking left
  for (let i = 0; i < 3; i++) {
    const sx = x + 24 + i * 52;
    const sy = y + h - 44;
    disc(sx + 8, sy - 26, 8, INK); // helmet
    rect(sx + 2, sy - 18, 12, 22, INK); // body
    rect(sx + 12, sy - 12, 26, 3, INK); // rifle
    rect(sx + 2, sy + 4, 5, 14, INK);
    rect(sx + 9, sy + 4, 5, 14, INK);
  }
  drawText(x + 12, y + 8, "BEIRUT AIRPORT ROAD", 1, WHITE);
}

// ---------- Scene 3: Chess — board, kings, and the score ----------
// An 8x8 board seen from above, a white king and black king facing off,
// and the match score in big type.
function sceneChess(x: number, y: number, w: number, h: number): void {
  rect(x, y, w, h, [232, 220, 196]);
  const bs = 72; // board size
  const sq = bs / 8;
  const bx = x + 12;
  const by = y + 6;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const light = (r + c) % 2 === 0;
      rect(bx + c * sq, by + r * sq, sq + 1, sq + 1, light ? [240, 220, 180] : [90, 60, 40]);
    }
  }
  frame(bx, by, bs, bs, INK, 2);
  // white king (crown + cross) on e4, black king on e5
  const kx = bx + 4 * sq + Math.floor(sq / 2);
  const ky = by + 4 * sq + Math.floor(sq / 2);
  disc(kx, ky, 6, WHITE);
  rect(kx - 1, ky - 12, 3, 7, WHITE);
  rect(kx - 4, ky - 10, 9, 3, WHITE);
  const qx = bx + 4 * sq + Math.floor(sq / 2);
  const qy = by + 3 * sq + Math.floor(sq / 2);
  disc(qx, qy, 6, INK);
  rect(qx - 1, qy - 12, 3, 7, INK);
  rect(qx - 4, qy - 10, 9, 3, INK);
  // score block on the right
  drawText(x + 116, y + 8, "5.5", 4, INK);
  drawText(x + 116, y + 40, "-", 3, RED);
  drawText(x + 116, y + 58, "3.5", 4, INK);
  drawText(x + 116, y + 90, "SINDAROV LEADS", 1, INK);
}

// ---------- Scene 4: Germany/Ukraine — embassy, drone, crack ----------
// A pale embassy building flying the German flag, a small drone above it,
// and a jagged crack running down its facade.
function sceneEmbassy(x: number, y: number, w: number, h: number): void {
  rect(x, y, w, h, [214, 224, 230]);
  // sky and smoke
  disc(x + 40, y + 20, 10, [150, 150, 150]);
  disc(x + 56, y + 14, 12, [160, 160, 160]);
  disc(x + 72, y + 22, 9, [150, 150, 150]);
  // drone
  const dx = x + w - 70;
  const dy = y + 26;
  rect(dx - 14, dy - 3, 28, 6, INK);
  rect(dx - 20, dy - 8, 10, 3, INK);
  rect(dx + 10, dy - 8, 10, 3, INK);
  disc(dx, dy + 6, 4, RED);
  seg(dx, dy + 10, dx - 8, dy + 30, RED, 2);
  seg(dx, dy + 10, dx + 8, dy + 30, RED, 2);
  // embassy building
  const bx = x + 40;
  const by = y + 52;
  rect(bx, by, 180, h - 74, [240, 236, 222]);
  frame(bx, by, 180, h - 74, INK, 3);
  // flag pole + German flag (black, red, gold)
  vline(bx + 90, by - 26, by, INK, 3);
  rect(bx + 93, by - 26, 42, 8, INK);
  rect(bx + 93, by - 18, 42, 8, RED);
  rect(bx + 93, by - 10, 42, 8, GOLD);
  // windows
  for (let r = 0; r < 3; r++)
    for (let c = 0; c < 4; c++)
      rect(bx + 14 + c * 42, by + 18 + r * 34, 26, 22, NAVY);
  // crack down the facade
  const crack: [number, number][] = [
    [bx + 96, by + 2], [bx + 88, by + 22], [bx + 100, by + 44], [bx + 90, by + 66],
    [bx + 102, by + 88], [bx + 94, by + 110], [bx + 104, by + 128],
  ];
  for (let i = 0; i < crack.length - 1; i++) seg(crack[i][0], crack[i][1], crack[i + 1][0], crack[i + 1][1], RED, 3);
  drawText(x + 12, y + h - 20, "KYIV - AMBASSADOR SUMMONED - 25 KILLED", 1, RED);
}

// ---------- Scene 5: Narang — podium, medal, target ----------
// A three-step podium with a gold medal and a shooting target behind it.
function scenePodium(x: number, y: number, w: number, h: number): void {
  rect(x, y, w, h, [238, 232, 214]);
  // shooting target top-left
  const tx = x + 52;
  const ty = y + 34;
  disc(tx, ty, 26, WHITE);
  ring(tx, ty, 26, INK, 2);
  disc(tx, ty, 18, RED);
  disc(tx, ty, 10, WHITE);
  disc(tx, ty, 4, RED);
  // podium steps (base lifted so the caption clears the lowest step)
  const base = y + h - 34;
  rect(x + 30, base - 34, 56, 34, [170, 170, 170]);
  rect(x + 86, base - 62, 56, 62, GOLD);
  rect(x + 142, base - 46, 56, 46, [196, 130, 80]);
  frame(x + 30, base - 34, 56, 34, INK, 2);
  frame(x + 86, base - 62, 56, 62, INK, 2);
  frame(x + 142, base - 46, 56, 46, INK, 2);
  drawCentred(x + 58, base - 28, "2", 3, INK);
  drawCentred(x + 114, base - 56, "1", 3, INK);
  drawCentred(x + 170, base - 40, "3", 3, INK);
  // gold medal hanging over the top step
  disc(x + 114, base - 78, 14, GOLD);
  ring(x + 114, base - 78, 14, [120, 88, 20], 2);
  drawCentred(x + 114, base - 86, "1", 2, INK);
  drawText(x + 12, y + h - 20, "UNOPPOSED - FOUR-YEAR TERM", 1, INK);
}

// ---------- Scene 6: UN aid — hands, grain, and the appeal ----------
// A rising sun over dry land, a bowl of grain, and the $2.8bn figure.
function sceneAid(x: number, y: number, w: number, h: number): void {
  rect(x, y, w, h, [250, 238, 200]);
  // sun, top right so it never covers the "$2.8 BN" figure
  disc(x + 225, y + 40, 20, AMBER);
  for (let a = 0; a < 360; a += 30) {
    const rad = (a * Math.PI) / 180;
    seg(x + 225 + Math.round(26 * Math.cos(rad)), y + 40 + Math.round(26 * Math.sin(rad)),
        x + 225 + Math.round(32 * Math.cos(rad)), y + 40 + Math.round(32 * Math.sin(rad)), AMBER, 3);
  }
  // dry ground
  rect(x, y + 78, w, h - 78, [206, 178, 120]);
  seg(x + 10, y + 96, x + 90, y + 96, [160, 120, 60], 2);
  seg(x + 100, y + 110, x + 200, y + 110, [160, 120, 60], 2);
  seg(x + 30, y + 124, x + 150, y + 124, [160, 120, 60], 2);
  // bowl of grain
  const bx = x + 190;
  const by = y + 118;
  tri(bx - 44, by - 10, bx + 44, by - 10, bx, by + 26, TEAL);
  for (let i = 0; i < 9; i++) {
    const gx = bx - 32 + i * 8;
    disc(gx, by - 14 - (i % 3) * 4, 4, GOLD);
  }
  // the appeal figure
  drawText(x + 12, y + 8, "$2.8 BN", 4, RED);
  drawText(x + 12, y + h - 20, "HORN OF AFRICA - HUNGER APPEAL", 1, INK);
}

// ---------- Page layout ----------
function drawPage(): void {
  rect(0, 0, W, H, PAPER);

  // Masthead
  drawCentred(W / 2, 26, "THE WORLD IN ONE PICTURE", 5, INK);
  hline(24, 1000, 70, INK, 3);

  // Calendar band
  rect(24, 78, 976, 48, RED);
  drawCentred(W / 2, 88, "SATURDAY 5 DECEMBER 2026", 4, WHITE);

  // Strapline
  drawCentred(
    W / 2,
    136,
    "SIX STORIES FROM ONE DAY - EVERY ONE FIRST REPORTED IN THE OVERNIGHT EDITIONS",
    2,
    GREY,
  );

  // ---- Lead panel: Bitcoin ----
  const lx = 24;
  const ly = 156;
  const lw = 584;
  const lh = 360;
  panel(lx, ly, lw, lh);
  kicker(lx + 16, ly + 14, "MARKETS - BITCOIN", RED);
  head(lx + 16, ly + 42, "BITCOIN CRASHES", 4, INK);
  drawPara(
    lx + 16,
    ly + 80,
    "BITCOIN FALLS BELOW $50,000 FOR THE FIRST TIME SINCE AUGUST 2024, DOWN 7-8% IN A DAY ON FEARS AI ADVANCES COULD THREATEN THE CRYPTOGRAPHY BEHIND DIGITAL ASSETS.",
    lw - 32,
    2,
    INK,
  );
  sceneBitcoin(lx + 16, ly + 158, lw - 32, 180);
  drawText(lx + 16, ly + 344, "FIRST REPORTED 5 DECEMBER 2026 - SOURCE: WALL STREET JOURNAL", 1, GREY);

  // ---- Right column: Lebanon ----
  const rx = 624;
  const rw = 376;
  panel(rx, 156, rw, 174);
  kicker(rx + 16, 156 + 12, "LEBANON - BEIRUT", RED);
  head(rx + 16, 156 + 36, "3 SOLDIERS WOUNDED", 3, INK);
  sceneLebanon(rx + 16, 156 + 64, rw - 32, 104);

  // ---- Right column: Chess ----
  panel(rx, 342, rw, 174);
  kicker(rx + 16, 342 + 12, "CHESS - GENEVA", RED);
  head(rx + 16, 342 + 36, "DRAW IN GAME 9", 3, INK);
  sceneChess(rx + 16, 342 + 64, rw - 32, 104);

  // ---- Bottom row ----
  const by = 528;
  const bh = 360;
  const bw = 312;
  // Embassy
  panel(24, by, bw, bh);
  kicker(24 + 16, by + 12, "GERMANY - UKRAINE", RED);
  head(24 + 16, by + 36, "EMBASSY HIT", 3, INK);
  drawPara(
    24 + 16,
    by + 66,
    "GERMANY SUMMONS RUSSIA'S AMBASSADOR AFTER A DRONE STRIKE HITS ITS KYIV EMBASSY.",
    bw - 32,
    2,
    INK,
  );
  sceneEmbassy(24 + 16, by + 150, bw - 32, 196);
  // Narang
  panel(352, by, bw, bh);
  kicker(352 + 16, by + 12, "SPORT - INDIA", RED);
  head(352 + 16, by + 36, "NARANG LEADS IOA", 3, INK);
  drawPara(
    352 + 16,
    by + 66,
    "GAGAN NARANG, OLYMPIC BRONZE MEDALLIST, BECOMES INDIAN OLYMPIC ASSOCIATION PRESIDENT.",
    bw - 32,
    2,
    INK,
  );
  scenePodium(352 + 16, by + 150, bw - 32, 196);
  // UN aid
  panel(680, by, bw, bh);
  kicker(680 + 16, by + 12, "AID - HORN OF AFRICA", RED);
  head(680 + 16, by + 36, "$2.8BN APPEAL", 3, INK);
  drawPara(
    680 + 16,
    by + 66,
    "THE UN APPEALS FOR $2.8 BILLION IN AID TO TACKLE HUNGER AND FAMINE RISK.",
    bw - 32,
    2,
    INK,
  );
  sceneAid(680 + 16, by + 150, bw - 32, 196);

  // ---- Ticker ----
  rect(24, 900, 976, 40, NAVY);
  drawCentred(
    W / 2,
    913,
    "BITCOIN <$50,000 - 3 SOLDIERS WOUNDED - GAME 9 DRAW - EMBASSY HIT - NARANG - $2.8BN",
    2,
    WHITE,
  );

  // ---- Sources footer ----
  drawCentred(
    W / 2,
    950,
    "SOURCES: AL JAZEERA - WALL STREET JOURNAL - CHESS.COM - THE HINDU - 5 DEC 2026 REPORTS",
    1,
    INK,
  );
  drawCentred(
    W / 2,
    966,
    "ALL SIX STORIES FIRST REPORTED IN THE OVERNIGHT EDITIONS OF SATURDAY 5 DECEMBER 2026",
    1,
    INK,
  );
  drawCentred(
    W / 2,
    984,
    "ALSO TODAY: WORLD SOIL DAY - INTERNATIONAL VOLUNTEER DAY",
    1,
    GREY,
  );
}

// ---------- main ----------
function main(): void {
  const here = dirname(fileURLToPath(import.meta.url));
  const outDir =
    process.argv[2] ?? process.env.MAKEFUN_OUTPUT_DIR ?? join(here, "output");
  drawPage();
  const png = pngEncode(W, H, canvas);
  mkdirSync(outDir, { recursive: true });
  writeFileSync(join(outDir, "entry.png"), png);
}

main();
