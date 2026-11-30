const fs = require("fs");
const path = require("path");
const { encodePNG } = require("./png");
const ART = require("./art");
const { N, PALETTE } = ART;

function hex(c) {
  return [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
}
function outline(rows, silhouette = false) {
  const g = rows.map(r => r.split(""));
  const out = Array.from({ length: N }, () => Array(N).fill(null));
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const ch = g[y][x];
    out[y][x] = ch === "." ? null : hex(PALETTE[ch] || "#ff00ff");
  }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    if (out[y][x]) continue;
    let lit = 0, shadow = 0;
    for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= N || ny >= N) continue;
      if (!out[ny][nx]) continue;
      if (dy > 0 || dx > 0) lit++; else shadow++;
    }
    if (!lit && !shadow) continue;
    if (silhouette) out[y][x] = [58, 74, 96];
    else if (lit && !shadow) out[y][x] = hex(PALETTE.u);
    else if (shadow && !lit) out[y][x] = hex(PALETTE.O);
    else out[y][x] = hex(PALETTE.o);
  }
  return out;
}
function raster(pix, bg = [13, 20, 29]) {
  const buf = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const p = pix[y][x];
    const i = (y * N + x) * 4;
    if (p) { buf[i] = p[0]; buf[i + 1] = p[1]; buf[i + 2] = p[2]; buf[i + 3] = 255; }
    else { buf[i] = bg[0]; buf[i + 1] = bg[1]; buf[i + 2] = bg[2]; buf[i + 3] = 0; }
  }
  return buf;
}
function scaleTo(pix, w, h, sx) {
  const W = w * sx, H = h * sx;
  const buf = new Uint8Array(W * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const p = pix[Math.floor(y / sx)][Math.floor(x / sx)];
    const i = (y * W + x) * 4;
    if (p) { buf[i] = p[0]; buf[i + 1] = p[1]; buf[i + 2] = p[2]; buf[i + 3] = 255; }
    else { buf[i] = 18; buf[i + 1] = 26; buf[i + 2] = 36; buf[i + 3] = 255; }
  }
  return { buf, W, H };
}
function writePNG(file, pix, crop, sx) {
  const [x0, y0, x1, y1] = crop || [0, 0, N, N];
  const sub = [];
  for (let y = y0; y < y1; y++) sub.push(pix[y].slice(x0, x1));
  const w = x1 - x0, h = y1 - y0;
  const { buf, W, H } = scaleTo(sub, w, h, sx);
  fs.writeFileSync(file, encodePNG(W, H, buf));
}

const dir = path.join(__dirname, "out");
fs.mkdirSync(dir, { recursive: true });

const rows = ART.buildFrame(0, false);
const pix = outline(rows);
writePNG(path.join(dir, "f0.png"), pix, null, 6);
writePNG(path.join(dir, "f0_1x.png"), pix, null, 3);
writePNG(path.join(dir, "head.png"), pix, [18, 0, 74, 58], 8);
const sil = outline(rows, true);
writePNG(path.join(dir, "sil.png"), sil, null, 6);

// comparativa de los 8 frames
const frames = [];
for (let f = 0; f < 8; f++) frames.push(outline(ART.buildFrame(f, false)));
const SX = 3, W = N * 8 * SX, H = N * SX;
const buf = new Uint8Array(W * H * 4);
for (let f = 0; f < 8; f++) {
  for (let y = 0; y < N * SX; y++) for (let x = 0; x < N * SX; x++) {
    const p = frames[f][Math.floor(y / SX)][Math.floor(x / SX)];
    const i = (y * W + f * N * SX + x) * 4;
    if (p) { buf[i] = p[0]; buf[i + 1] = p[1]; buf[i + 2] = p[2]; buf[i + 3] = 255; }
    else { buf[i] = 20; buf[i + 1] = 28; buf[i + 2] = 38; buf[i + 3] = 255; }
  }
}
fs.writeFileSync(path.join(dir, "sheet.png"), encodePNG(W, H, buf));

// volcado ASCII del frame 0 para revisar píxeles
let txt = "";
for (let y = 0; y < N; y++) txt += String(y).padStart(2, "0") + " " + rows[y] + "\n";
fs.writeFileSync(path.join(dir, "f0.txt"), txt);
console.log("ok", rows.reduce((a, r) => a + r.split("").filter(c => c !== ".").length, 0), "px ocupados");
