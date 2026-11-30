const fs=require("fs");
let c=fs.readFileSync("art.js","utf8");
const a=c.indexOf("function paintCrest(p, f) {");
const b=c.indexOf("/* ================================== CABEZA");
const nuevo=`function paintCrest(p, f) {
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
`;
c=c.slice(0,a)+nuevo+"\n"+c.slice(b);
// paleta: contorno cálido del fuego
c=c.replace('  m: "#5a1320", t: "#e05a64", k: "#fdf3d8", g: "#c8a274",','  m: "#5a1320", t: "#e05a64", k: "#fdf3d8", g: "#c8a274",\n  z: "#65111a",');
fs.writeFileSync("art.js",c);
console.log("crest ok");
