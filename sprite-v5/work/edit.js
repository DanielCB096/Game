const fs=require("fs");
let h=fs.readFileSync("head.js","utf8");
// 1) cejas: quitar linea brillante continua que produce efecto "gafas"
h=h.replace('  p.line(32, Y(24.8), 39, Y(23.4), "l", T);\n','  p.dot(35, Y(24.2), "l", T);\n  p.dot(38, Y(24), "l", T);\n');
h=h.replace('  p.line(47, Y(24.6), 58, Y(23.8), "l", T);\n','  p.dot(51, Y(24.2), "l", T);\n  p.dot(55, Y(24), "l", T);\n');
// 2) boca: sonrisa diagonal con comisura alta
h=h.replace(`  P([[29.2, 37.8], [37, 38.4], [43.4, 37.4], [42, 39.4], [36.4, 40.2], [30.2, 39.4]], "m", (x, y) => T(x, y - oy));
  p.line(29.2, Y(37.6), 37, Y(38.2), "O");
  p.line(37, Y(38.2), 43.4, Y(37.2), "O");
  p.line(30.2, Y(39.4), 36.4, Y(40.2), "d");
  p.line(36.4, Y(40.2), 42, Y(39.4), "d");
  p.poly([[34.6, 39.6], [39.2, 39.6], [38.6, 40.2], [35, 40.2]], "t", (x, y) => T(x, y - oy));
  D(44, 37.8, "o");
  D(44.4, 37.2, "d");
  // colmillos
  p.poly([[31.6, 38], [32.8, 38.1], [32.4, 39.8]], "k", (x, y) => T(x, y - oy));
  D(32.2, 39.9, "g");
  D(41.6, 37.6, "k");`,`  P([[29.6, 39], [36, 39.4], [43.6, 37.6], [42.6, 39.4], [36.2, 40.4], [30.2, 40]], "m", (x, y) => T(x, y - oy));
  p.line(29.6, Y(38.8), 36, Y(39.2), "O");
  p.line(36, Y(39.2), 43.6, Y(37.4), "O");
  p.line(30.2, Y(40), 36.2, Y(40.4), "d");
  p.line(36.2, Y(40.4), 42.6, Y(39.4), "d");
  p.poly([[34.4, 39.9], [39, 39.8], [38.4, 40.4], [34.8, 40.4]], "t", (x, y) => T(x, y - oy));
  D(44.2, 38, "o");
  D(44.4, 37.2, "d");
  // colmillo frontal pequeno
  p.poly([[31.8, 39.1], [32.6, 39.2], [32.4, 40.3]], "k", (x, y) => T(x, y - oy));
  D(32.4, 40.3, "g");
  D(42, 37.9, "k");`);
// 3) parpados: arco de almendra en vez de linea recta
h=h.replace('    p.line(32.6, Y(26.2), 40.8, Y(25.6), "O", (x, y) => T(x, y - oy));','    p.line(32.6, Y(26.4), 35.4, Y(25.4), "O", (x, y) => T(x, y - oy));\n    p.line(35.4, Y(25.4), 38.6, Y(25.4), "O", (x, y) => T(x, y - oy));\n    p.line(38.6, Y(25.4), 40.8, Y(26.2), "O", (x, y) => T(x, y - oy));');
h=h.replace('    p.line(48.8, Y(26.2), 55.2, Y(25.8), "O", (x, y) => T(x, y - oy));','    p.line(48.8, Y(26.4), 51.4, Y(25.6), "O", (x, y) => T(x, y - oy));\n    p.line(51.4, Y(25.6), 53.6, Y(25.6), "O", (x, y) => T(x, y - oy));\n    p.line(53.6, Y(25.6), 55.2, Y(26.2), "O", (x, y) => T(x, y - oy));');
// 4) puente: no invadir el ojo cercano
h=h.replace('  P([[42.6, 26.4], [44, 29.4], [37.6, 32.6], [30.6, 33.6], [28.4, 31], [31.6, 28.6], [37, 27]], "q", T);','  P([[42.6, 26.4], [44, 29.4], [37.6, 32.6], [30.6, 33.6], [28.4, 31], [31.6, 28.6], [36.4, 28.6]], "q", T);');
fs.writeFileSync("head.js",h);
console.log("edits ok");
