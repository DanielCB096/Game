/* BRASAL v5 · módulo de arte (iteración local en Node) */
const N = 96;
const SHIFT = { x: 5, y: 0 };

const PALETTE = {
  O: "#1c0a12", o: "#3f1420", u: "#7b2a18",
  H: "#ffe6a8", l: "#ffc26a", q: "#f28f3c", b: "#e2621c", d: "#b0361a", e: "#7a1c22",
  W: "#fffaea", B: "#fce0ae", c: "#d79a63", C: "#a9613a",
  K: "#fffdf0", Y: "#ffe14a", f: "#ff9a1e", F: "#f04a12", R: "#a8121c",
  w: "#faf4e6", s: "#c9a98a", I: "#f8a41c", i: "#c2560d", p: "#180a10",
  m: "#5a1320", t: "#e05a64", k: "#fdf3d8", g: "#c8a274",
  z: "#65111a",
};

function insidePoly(pts, x, y) {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const xi = pts[i][0], yi = pts[i][1], xj = pts[j][0], yj = pts[j][1];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

class Painter {
  constructor(dx = SHIFT.x, dy = SHIFT.y) {
    this.dx = dx; this.dy = dy;
    this.g = Array.from({ length: N }, () => Array(N).fill("."));
  }
  dot(x, y, c) {
    const px = Math.round(x + this.dx), py = Math.round(y + this.dy);
    if (px >= 0 && px < N && py >= 0 && py < N) this.g[py][px] = c;
  }
  at(x, y) {
    const px = Math.round(x + this.dx), py = Math.round(y + this.dy);
    if (px < 0 || px >= N || py < 0 || py >= N) return ".";
    return this.g[py][px];
  }
  span(y, x0, x1, c, test) {
    for (let x = Math.ceil(x0 - 0.5); x <= Math.ceil(x1 - 0.5) - 1; x++) {
      if (!test || test(x + 0.5, y + 0.5)) this.dot(x, y, c);
    }
  }
  rows(list, c) { for (const [y, a, b] of list) this.span(y, a, b, c); }
  poly(pts, c, test) {
    let minY = Infinity, maxY = -Infinity, minX = Infinity, maxX = -Infinity;
    for (const [x, y] of pts) {
      if (y < minY) minY = y; if (y > maxY) maxY = y;
      if (x < minX) minX = x; if (x > maxX) maxX = x;
    }
    for (let y = Math.ceil(minY - 0.5); y <= Math.ceil(maxY - 0.5) - 1; y++) {
      for (let x = Math.ceil(minX - 0.5); x <= Math.ceil(maxX - 0.5) - 1; x++) {
        if (insidePoly(pts, x + 0.5, y + 0.5) && (!test || test(x + 0.5, y + 0.5))) this.dot(x, y, c);
      }
    }
  }
  disc(cx, cy, rx, ry, c, test) {
    const pts = [];
    for (let a = 0; a < 24; a++) {
      const t = (a / 24) * Math.PI * 2;
      pts.push([cx + Math.cos(t) * rx, cy + Math.sin(t) * ry]);
    }
    this.poly(pts, c, test);
  }
  line(x0, y0, x1, y1, c, test) {
    const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * 2;
    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      const x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t;
      if (!test || test(x, y)) this.dot(x, y, c);
    }
  }
  capsule(x0, y0, x1, y1, r0, r1, c, test) {
    const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1) * 3;
    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      const cx = x0 + (x1 - x0) * t, cy = y0 + (y1 - y0) * t;
      const r = r0 + (r1 - r0) * t;
      this.disc(cx, cy, r, r, c, test);
    }
  }
  rowsOut() { return this.g.map(r => r.join("")); }
}

/* ============================ SILUETA DE CABEZA ============================ */
const HEAD = [
  [17, 43, 52], [18, 41, 55], [19, 39, 57], [20, 38, 58], [21, 37, 59],
  [22, 36, 60], [23, 35, 61], [24, 33, 62], [25, 32, 62], [26, 31, 63],
  [27, 31, 63], [28, 32, 62], [29, 30, 62], [30, 28, 62], [31, 27, 61],
  [32, 26, 61], [33, 25, 61], [34, 25, 60], [35, 26, 60], [36, 27, 59],
  [37, 27, 59], [38, 28, 58], [39, 28, 58], [40, 29, 57], [41, 29, 57],
  [42, 30, 56], [43, 30, 55], [44, 31, 54], [45, 32, 53], [46, 34, 52],
  [47, 36, 51], [48, 38, 49],
];
function headTest(x, y) {
  const yi = Math.floor(y);
  for (const [yy, a, b] of HEAD) if (yy === yi && x >= a && x <= b + 1) return true;
  return false;
}

/* ================================ CRESTA ================================== */
function paintCrest(p, f) {
  const fl = [0, 1, 1, 2, 1, 0, -1, 0];
  const sw = [0, 0, 1, 1, 1, 0, -1, 0];
  const m = fl[f], s = sw[f];
  const ch = (x) => x + s;

  // lengua trasera (derecha)
  const bT = ch(58);
  p.poly([[53, 24], [54, 20], [55.4, 15], [56.6, 10], [bT - 1, 8], [bT + 1, 8.4],
          [60, 12], [61.6, 17], [63.4, 21], [63.6, 24]], "F");
  p.poly([[55, 24], [55.8, 20], [56.8, 16], [58, 12], [59, 13], [60.4, 17], [61.4, 21], [61.6, 24]], "f");
  p.poly([[57, 24], [57.6, 20], [58.4, 16], [58.8, 14], [59.4, 18], [60, 22], [60, 24]], "Y");
  p.line(bT, 9, bT + 1, 12, "R");

  // lengua principal (centro)
  const tM = ch(47);
  p.poly([[41.6, 24], [42.4, 19], [43.8, 13], [45.4, 7], [tM - 0.8, 2.6 + m * -0.6], [tM + 0.8, 3],
          [48.8, 8], [50.2, 14], [51.2, 19], [52, 24]], "F");
  p.poly([[43.8, 24], [44.4, 19], [45.6, 14], [tM - 0.4, 8], [tM + 0.4, 9], [48, 15], [49.4, 20], [50, 24]], "f");
  p.poly([[45.6, 24], [46.2, 19], [tM - 0.4, 13], [tM - 0.2, 10], [tM + 0.2, 12], [47.8, 17], [48.6, 22], [48.8, 24]], "Y");
  p.poly([[46.4, 24], [46.8, 20], [47.2, 17], [47.6, 20], [47.8, 24]], "K");
  p.line(tM, 3.4 + m * -0.6, tM + 0.6, 6, "R");

  // lengua delantera (izquierda)
  const tL = ch(37);
  p.poly([[32.6, 24], [33.4, 20], [34.8, 15], [tL - 1, 11.4], [tL + 1, 11], [38.4, 15], [39.6, 20], [40.8, 24]], "F");
  p.poly([[34.4, 24], [35, 20], [tL - 0.6, 15], [tL + 0.4, 14], [38, 18], [39, 22], [39.4, 24]], "f");
  p.poly([[35.8, 24], [36.4, 20], [tL, 16.6], [tL + 0.4, 18], [37.6, 21], [38, 24]], "Y");
  p.line(tL, 12, tL + 0.6, 15, "R");
  p.dot(tL - 0.4, 13.4, "Y");

  // brasa suelta
  if (f % 4 === 0) p.dot(43, 8, "f");
  if (f % 4 === 2) p.dot(52, 6, "Y");
}

/* ================================== CABEZA ================================ */
/* ================================== CABEZA ================================ */
/* ================================== CABEZA ================================ */
/* ================================== CABEZA ================================ */
/* ================================== CABEZA ================================ */
/* ================================== CABEZA ================================ */
/* ================================== CABEZA ================================ */
const EYE_NEAR = [
  "..ooooo...",
  ".owwwiio..",
  ".owIIppw..",
  ".owIIppIo.",
  ".oIIIppIIo",
  ".oIIIppIIo",
  "..oIIwoo..",
  "...oooo...",
];
const EYE_FAR = [
  "..oooo...",
  ".owwio...",
  ".owIppo..",
  ".owIppIo.",
  ".oIIppIIo",
  "..oIIwo..",
  "...oooo..",
];

function paintBlock(p, block, x0, y0) {
  for (let r = 0; r < block.length; r++) {
    const row = block[r];
    for (let c = 0; c < row.length; c++) {
      const ch = row[c];
      if (ch !== ".") p.dot(x0 + c, y0 + r, ch);
    }
  }
}

function paintHead(p, oy = 0, blink = false) {
  const T = (x, y) => headTest(x, y - oy);
  const Y = y => y + oy;
  const P = (pts, c, test) => p.poly(pts.map(([x, y]) => [x, Y(y)]), c, test ? (x, yy) => test(x, yy - oy) : undefined);
  const D = (x, y, c) => p.dot(x, Y(y), c);
  for (const [y, a, b] of HEAD) p.span(Y(y), a, b, "b");

  // --- cráneo
  P([[36, 23], [38, 19], [44, 17], [52, 18.4], [58, 21.4], [54, 25], [43, 25.6], [34, 24.4]], "q", T);
  P([[38, 22], [40, 19.6], [46, 18], [52, 19.4], [55, 21.6], [51, 24], [43, 24.8], [36, 23.4]], "l", T);
  P([[40, 19.6], [45, 18.6], [48, 19], [46, 20.8], [41, 21]], "H", T);
  P([[54, 21.4], [58, 23.4], [61, 27], [61, 32], [59, 37], [56, 41], [53, 43], [56, 38], [58, 32], [57, 26], [53, 23.4]], "d", T);
  P([[60, 26], [62, 30], [61, 35], [58, 40], [55, 43], [58, 37], [59, 32]], "e", T);
  P([[55, 28], [58, 31], [57, 37], [54, 41], [55, 35], [55.5, 31]], "q", T);
  P([[37, 23.8], [44, 22.6], [53, 23.2], [56, 25.4], [48, 26], [40, 25.8], [34, 24.8]], "q", T);
  p.line(38, Y(24.4), 52, Y(23.8), "l", T);

  // --- ceja cercana (repisa con plano superior y borde inferior)
  P([[31.4, 26.2], [33, 23.6], [39, 23], [43, 24.4], [42.6, 26], [36, 25.8], [32, 26.8]], "q", T);
  p.line(32.4, Y(25), 38.4, Y(23.8), "l", T);
  p.line(32, Y(26.2), 42.6, Y(26), "d", T);
  D(37, Y(23.8), "H");
  // ceja lejana
  P([[46.6, 26], [50, 23.8], [56, 23.6], [60.4, 25], [60.4, 26.4], [54, 26.2], [47, 26.8]], "q", T);
  p.line(47.4, Y(24.8), 58, Y(24), "l", T);
  p.line(47, Y(26), 60, Y(25.8), "d", T);
  D(52, Y(24.2), "H");
  // glabela
  P([[42.6, 23.8], [45.8, 23.8], [46.2, 26.4], [44.6, 27.8], [42.8, 26.6]], "l", T);
  D(44.2, Y(24.2), "H");
  D(43.6, Y(27.4), "q");

  // --- sombra de párpado / cuenca (suave, sin máscara oscura)
  p.line(32.6, Y(27.2), 41.4, Y(26.8), "d", T);
  p.line(49, Y(27.2), 55.6, Y(26.8), "d", T);

  // --- puente nasal
  P([[42.6, 26.6], [44, 29.6], [37.6, 32.8], [30.6, 33.8], [28.4, 31.2], [31.6, 28.8], [36.4, 28.8]], "q", T);
  P([[42.6, 27], [41.6, 29.4], [36, 32], [29.6, 32.8], [30.4, 30.4], [36.4, 28.4]], "l", T);
  p.line(41.4, Y(27.6), 30.4, Y(31), "H", T);
  P([[38.4, 29.6], [44.6, 29], [47, 32.6], [44, 36.8], [38.4, 36]], "q", T);
  P([[42.6, 31.2], [45.6, 30.8], [46.2, 33.6], [42, 36.2]], "d", T);
  p.line(44.6, Y(31.6), 43.4, Y(36.8), "d", T);

  // --- nariz
  P([[25.4, 31.2], [29, 29.6], [32.6, 30.8], [33.2, 34.6], [29.4, 36.6], [26, 35.2]], "l", T);
  P([[26.4, 33], [31, 32.2], [31.6, 34.6], [27.8, 36]], "q", T);
  p.line(26.2, Y(30.8), 29.6, Y(30), "H", T);
  D(27.4, Y(31), "H");
  // fosa nasal cercana
  p.poly([[27.2, 33.2], [28.8, 33], [28.8, 34.4], [27.2, 34.8]], "O", T);
  D(28.2, Y(34), "o");
  D(31, Y(33), "o");
  D(31.6, Y(33.4), "O");
  D(30.8, Y(32.4), "H");
  p.line(26.4, Y(35.2), 32, Y(36), "d", T);

  // --- mejilla lejana
  P([[43.6, 33.6], [51, 32.2], [57.4, 33.8], [59, 38.6], [55.4, 42.6], [49, 43.2], [44, 40]], "b", T);
  P([[46, 34.6], [52, 33.4], [56.4, 34.8], [55.4, 39], [50.4, 40.8]], "q", T);
  p.line(48.5, Y(36.6), 54, Y(35.8), "l", T);
  p.line(45, Y(38.6), 50, Y(40.2), "d", T);
  p.line(51.4, Y(40.6), 56.4, Y(42), "d", T);
  D(57.8, Y(38.8), "e");

  // --- labio superior
  P([[25.8, 35], [31.8, 35.4], [40, 36.8], [39, 38.8], [30.4, 39.2], [26.4, 37.4]], "l", T);
  P([[26.8, 36.6], [32.4, 36.8], [38.2, 38], [34.8, 39], [27.8, 38.6]], "q", T);
  p.line(26.2, Y(35.6), 31.8, Y(36), "d", T);

  // --- boca (sonrisa con comisura elevada)
  p.line(29.6, 39.2, 34, 40.2, "O");
  p.line(34, 40.2, 39.6, 40.2, "O");
  p.line(39.6, 40.2, 44, 38.8, "O");
  D(44.6, 39.4, "o");
  D(44.4, 38.4, "d");
  // interior
  p.line(31, 40.2, 34, 41, "m");
  p.line(34, 41, 39.6, 41, "m");
  p.line(39.6, 41, 43, 39.8, "m");
  // lengua
  p.line(36, 41, 39, 41, "t");
  // colmillos
  p.poly([[31.4, 39.6], [32.4, 39.7], [32, 40.9]], "k", (x, y) => T(x, y - oy));
  D(32, 41, "g");
  D(41.4, 39.4, "k");
  // labio inferior
  p.line(30.4, 41.8, 35, 42.2, "q");
  p.line(35, 42.2, 43.6, 41, "d");

  // --- mandíbula / mentón
  P([[30.8, 42.2], [38, 42.8], [45.6, 41.4], [48.6, 44], [44.6, 46.6], [34, 47], [31.2, 45]], "b", T);
  P([[31.8, 43.2], [37, 43.6], [42.6, 42.6], [45.6, 44.2], [41.6, 46], [34, 46.4], [32.4, 44.8]], "q", T);
  p.line(32.4, Y(43.8), 37, Y(44.4), "l", T);
  p.line(36, Y(42.8), 44.6, Y(41.6), "d", T);
  p.line(33.4, Y(46.4), 46.6, Y(45.4), "e", T);
  p.line(37, Y(47), 47.6, Y(46), "o", T);

  // --- OJOS
  if (blink) {
    p.line(33.4, Y(29.6), 36, Y(30.6), "O");
    p.line(36, Y(30.6), 39.6, Y(30), "O");
    p.line(34, Y(31.1), 39, Y(31.2), "d", T);
    D(37, Y(29.8), "w");
    p.line(49.2, Y(29.8), 51.6, Y(30.6), "O");
    p.line(51.6, Y(30.6), 54.2, Y(30), "O");
    p.line(50, Y(31.1), 54, Y(31.1), "d", T);
  } else {
    paintBlock(p, EYE_NEAR, 32, 25 + oy);
    paintBlock(p, EYE_FAR, 48, 25 + oy);
  }
}

/* ================================== CUERPO ================================ */
const TORSO = [
  [49, 40, 51], [50, 38, 53], [51, 36, 54], [52, 35, 56], [53, 34, 58],
  [54, 33, 59], [55, 32, 60], [56, 32, 61], [57, 32, 61], [58, 32, 62],
  [59, 32, 62], [60, 33, 62], [61, 33, 62], [62, 34, 62], [63, 34, 61],
  [64, 35, 61], [65, 35, 60], [66, 36, 60], [67, 36, 60], [68, 37, 60],
  [69, 37, 59], [70, 37, 59], [71, 38, 59], [72, 39, 58],
];
function paintTorso(p, breath = 0) {
  const w = y => (y <= 52 ? 0.15 : y >= 69 ? 0 : 1 - (y - 52) / 17);
  const spans = TORSO.map(([y, a, b]) => [y - Math.round(breath * w(y)), a, b]);
  for (const [y, a, b] of spans) p.span(y, a, b, "b");
  const inT = (x, y) => spans.some(([yy, a, b]) => yy === Math.floor(y) && x >= a && x <= b + 1);

  // pecho iluminado (frente izquierda)
  p.poly([[34, 53], [41, 50], [44, 57], [41, 66], [38, 71], [33, 68], [31, 61]], "q", inT);
  p.poly([[35, 54], [39, 52], [41, 58], [39, 66], [36, 69], [33, 62]], "l", inT);
  p.poly([[36, 54], [38, 53], [39, 57.5], [37, 61], [34.5, 59]], "H", inT);
  // costado derecho en sombra
  p.poly([[57, 51], [61, 55], [62, 60], [62, 67], [59, 72], [55, 72], [58, 66], [57, 58]], "d", inT);
  p.poly([[60, 56], [62, 60], [62, 68], [59, 72], [61, 66]], "e", inT);
  // sombra proyectada por la cabeza sobre el pecho
  p.poly([[36, 52], [56, 51], [58, 56], [50, 57.5], [40, 57]], "d", inT);
  p.line(37, 55.6, 56, 55, "e", inT);
  // vientre crema
  p.poly([[37, 55], [45, 54], [49, 59], [49.5, 65], [47.5, 69.5], [42, 71.5], [37, 70], [35, 64], [35, 58]], "B", inT);
  p.poly([[38, 56], [43, 55.5], [46, 59], [46, 64], [43, 68], [38.5, 68], [36.5, 63], [36.5, 58]], "W", inT);
  p.line(35, 60, 36, 69, "c", inT);
  p.line(49.5, 60, 48, 68, "c", inT);
  p.line(38, 61.5, 46.5, 61.5, "c", inT);
  p.line(38, 65.5, 46, 65.5, "c", inT);
  p.poly([[38, 69], [47, 68.5], [45, 71.5], [39, 71.5]], "c", inT);
  p.line(37, 55.5, 35.5, 62, "q", inT);
}

function paintNearArm(p, dy = 0) {
  // hombro
  p.disc(32, 56 + dy, 5.4, 5, "b");
  p.capsule(31, 58 + dy, 28, 64 + dy, 4.4, 4, "b");
  p.capsule(28, 64 + dy, 29.5, 69.5 + dy, 4, 3.6, "b");
  p.disc(30, 71 + dy, 3.8, 3.4, "b");
  // luz
  p.disc(30.5, 55.5 + dy, 3, 2.4, "l");
  p.capsule(29.8, 58 + dy, 27.4, 63.5 + dy, 2, 1.7, "q");
  p.capsule(27.8, 64.5 + dy, 29, 68.5 + dy, 1.8, 1.5, "q");
  p.disc(28.8, 70.5 + dy, 2, 1.6, "q");
  p.dot(31, 54.5 + dy, "H");
  p.dot(30, 54.5 + dy, "H");
  // separación con el torso (borde oscuro)
  p.line(35.8, 52.6 + dy, 34, 59 + dy, "o");
  p.line(33.4, 59 + dy, 32.8, 66 + dy, "o");
  p.line(33.2, 66.5 + dy, 33.6, 71 + dy, "o");
  p.line(30.6, 73.6 + dy, 33.4, 73.2 + dy, "d");
  // garras
  p.poly([[27.8, 72.4 + dy], [29.1, 72.4 + dy], [28.5, 74.8 + dy]], "k");
  p.poly([[30.2, 73.4 + dy], [31.5, 73.4 + dy], [31, 75.8 + dy]], "k");
  p.dot(28.5, 75.4 + dy, "g");
  p.dot(31, 76.4 + dy, "g");
}

function paintFarArm(p, dy = 0) {
  p.disc(58, 55 + dy, 5, 4.6, "d");
  p.capsule(58.5, 56.5 + dy, 60.5, 63.5 + dy, 4.4, 3.8, "d");
  p.capsule(60.5, 63.5 + dy, 61, 68.5 + dy, 3.8, 3.2, "d");
  p.disc(61, 70 + dy, 3.4, 3, "d");
  p.capsule(57.5, 55.5 + dy, 59.5, 62 + dy, 1.8, 1.6, "b");
  p.disc(59.8, 69 + dy, 1.8, 1.6, "b");
  p.line(62.8, 57 + dy, 62.2, 66 + dy, "e");
  p.poly([[59.6, 72.2 + dy], [60.9, 72.2 + dy], [60.7, 74.4 + dy]], "g");
  p.poly([[62.1, 71.8 + dy], [63.4, 71.8 + dy], [63.1, 74 + dy]], "g");
  p.dot(60.4, 74.6 + dy, "k");
  p.dot(63.1, 74.2 + dy, "k");
}

function paintLegs(p, dy = 0) {
  // ---- pierna lejana (detrás, algo más pequeña)
  p.disc(55, 72.5 + dy, 6.8, 6, "d");
  p.capsule(55.5, 75 + dy, 56.5, 80 + dy, 5.4, 4.8, "d");
  p.disc(56.5, 81.5 + dy, 5, 4, "d");
  // pie lejano
  p.poly([[51, 82 + dy], [62, 82 + dy], [63, 86 + dy], [50, 86 + dy]], "d");
  p.poly([[52, 82.6 + dy], [61, 82.6 + dy], [62, 84 + dy], [51.5, 84 + dy]], "b");
  p.line(51, 86 + dy, 62, 86 + dy, "e");
  [51.5, 56, 60.5].forEach((gx, i) => {
    p.poly([[gx, 86 + dy], [gx + 1.8, 86 + dy], [gx + 0.9, 87.8 + dy]], "k");
    p.dot(gx + 0.9, 88.2 + dy, "g");
    if (i < 2) p.line(gx + 2.6, 84.4 + dy, gx + 2.6, 85.6 + dy, "e");
  });

  // ---- pierna cercana (delantera, soporta el peso)
  p.disc(40.5, 72 + dy, 7.6, 6.8, "b");
  p.capsule(40.5, 75 + dy, 39, 79.5 + dy, 6.4, 5.4, "b");
  p.disc(38.5, 80.5 + dy, 5.6, 4.4, "b");
  // luz de la pierna
  p.capsule(37.5, 71 + dy, 36.5, 77 + dy, 3.2, 2.8, "q");
  p.disc(37.5, 72.5 + dy, 2.8, 2.4, "l");
  p.line(45.6, 71 + dy, 44.8, 78 + dy, "d");
  p.line(44.2, 78.5 + dy, 44, 81 + dy, "e");
  // pie cercano
  p.poly([[31, 81 + dy], [45, 81 + dy], [46, 85 + dy], [30, 85 + dy]], "b");
  p.poly([[32, 81.8 + dy], [44, 81.8 + dy], [45, 83.6 + dy], [31, 83.6 + dy]], "q");
  p.poly([[33, 81.6 + dy], [41, 81.6 + dy], [41.5, 82.8 + dy], [33.5, 82.8 + dy]], "l");
  p.line(30, 85 + dy, 46, 85 + dy, "d");
  // dedos y garras
  [31, 36.6, 42].forEach((gx, i) => {
    p.poly([[gx, 85 + dy], [gx + 2.6, 85 + dy], [gx + 1.3, 87.6 + dy]], "k");
    p.dot(gx + 1.3, 88 + dy, "g");
    if (i < 2) p.line(gx + 3.6, 83.4 + dy, gx + 3.6, 85 + dy, "C");
  });
  // separaciones
  p.line(47.6, 70 + dy, 47, 76 + dy, "o");
  p.line(34.4, 71.5 + dy, 35.4, 76 + dy, "o");
}

/* ================================== COLA ================================== */
function paintTail(p, fy) {
  const sway = Math.sin((fy / 8) * Math.PI * 2) * 2.2;
  const sway2 = Math.sin((fy / 8) * Math.PI * 2 + 1.2) * 1.5;
  const tx = 15 + sway, ty = 62 - sway2 * 0.5;
  p.capsule(35, 71, 29, 76, 6.6, 5.4, "b");
  p.capsule(29, 76, 22.5, 75.5, 5.4, 4.2, "b");
  p.capsule(22.5, 75.5, 17.5 + sway * 0.4, 70, 4.2, 3.2, "b");
  p.capsule(17.5 + sway * 0.4, 70, tx, ty, 3.2, 2.6, "b");
  p.line(34, 66.5, 28.5, 71, "l");
  p.line(28.5, 71, 22.5, 70.8, "l");
  p.line(22.5, 70.8, 17.5 + sway * 0.4, 66, "q");
  p.capsule(33, 70, 28.5, 73.5, 1.8, 1.4, "q");
  p.line(35, 75.5, 29, 79.5, "d");
  p.line(29, 79.5, 22.5, 79, "d");
  p.line(22.5, 79, 18 + sway * 0.4, 74, "d");
  p.line(18 + sway * 0.4, 74, tx + 1, ty + 2.6, "e");
  p.line(26.5, 72.4, 27, 77, "d");
  p.line(20.5, 71.6, 21, 76.2, "d");
  return { tx, ty };
}

/* ================================== FUEGO ================================= */
function paintFlame(p, tx, ty, fy) {
  const f1 = Math.sin((fy / 8) * Math.PI * 2) * 2.4;
  const f2 = Math.sin((fy / 8) * Math.PI * 2 + 1.9) * 2.2;
  const f3 = Math.sin((fy / 8) * Math.PI * 2 + 3.6) * 1.9;
  const bx = tx, by = ty;
  const tL = [bx - 8 + f1 * 0.5, by - 19 + f2 * 0.5];
  const tM = [bx - 1 + f3 * 0.4, by - 29 + f1 * 0.6];
  const tR = [bx + 7 + f2 * 0.4, by - 16 + f3 * 0.5];
  const outer = [
    [bx - 4.5, by + 2], [bx - 7, by - 4], [bx - 8, by - 11],
    [tL[0] - 1, tL[1] + 2], [tL[0], tL[1]], [tL[0] + 1.5, tL[1] + 3],
    [bx - 4 + f1 * 0.2, by - 13],
    [tM[0] - 1.5, tM[1] + 3], [tM[0], tM[1]], [tM[0] + 1.5, tM[1] + 3],
    [bx + 2 + f3 * 0.3, by - 14],
    [tR[0], tR[1]], [tR[0] + 1.5, tR[1] + 3],
    [bx + 8, by - 10], [bx + 7, by - 3], [bx + 5, by + 1],
  ];
  p.poly(outer, "F");
  p.poly([
    [bx - 3.5, by + 1], [bx - 5, by - 5], [bx - 4.5, by - 11],
    [tL[0] + 0.5, tL[1] + 4], [bx - 3, by - 12],
    [tM[0], tM[1] + 5], [bx + 1, by - 12], [tR[0] - 1, tR[1] + 4],
    [bx + 6, by - 8], [bx + 5, by],
  ], "f");
  p.line(tM[0], tM[1] + 1, tM[0], tM[1] + 5, "R");
  p.line(tL[0], tL[1] + 1, tL[0] + 1, tL[1] + 4, "R");
  p.line(tR[0], tR[1] + 1, tR[0], tR[1] + 4, "R");
  p.poly([
    [bx - 2.5, by + 1], [bx - 3, by - 6], [bx - 1, by - 12],
    [bx - 0.5, by - 17], [bx + 1, by - 12], [bx + 3, by - 7], [bx + 2.5, by],
  ], "Y");
  p.poly([[bx - 1.5, by + 1], [bx - 1.5, by - 4], [bx, by - 8], [bx + 1.5, by - 4], [bx + 1.5, by]], "K");
  if (fy % 4 !== 1) {
    const sx = bx + 9 + (fy % 2), sy = by - 16 - (fy % 5) * 2;
    p.dot(sx, sy, "Y");
    p.dot(sx - 1, sy + 2, "f");
  }
}

/* ================================== FRAME ================================= */
const ANIM = {
  breath: [0, 0, 1, 1, 1, 0, 0, 0],
  head: [0, 0, 1, 1, 1, 0, 0, 0],
  nearArm: [0, 1, 1, 0, 0, -1, -1, 0],
  farArm: [0, 0, 1, 1, 0, 0, -1, 0],
};

function buildFrame(fy, blink = false) {
  const p = new Painter();
  const breath = ANIM.breath[fy];
  const headDy = ANIM.head[fy];

  const { tx, ty } = paintTail(p, fy);
  paintFlame(p, tx, ty - 1, fy);

  paintFarArm(p, ANIM.farArm[fy]);
  paintLegs(p, 0);
  paintTorso(p, breath);
  paintNearArm(p, ANIM.nearArm[fy]);

  // cuello
  p.rows([[44, 41, 48], [45, 38, 51], [46, 37, 52], [47, 37, 52], [48, 37, 52], [49, 37, 53], [50, 38, 53], [51, 38, 54], [52, 39, 54], [53, 40, 54]], "b");
  p.poly([[38, 44], [44, 44], [43, 53], [39, 53]], "q");
  p.line(40, 46, 39.5, 52, "l");
  p.poly([[47, 44], [52, 44], [54, 53], [50, 53]], "d");
  p.line(47, 47, 46.5, 53, "e");
  p.line(39, 46, 52, 45, "d");

  paintCrest(p, fy);
  paintHead(p, headDy, blink);
  return p.rowsOut();
}

if (typeof module !== "undefined") {
  module.exports = { N, PALETTE, buildFrame, Painter, SHIFT };
}
