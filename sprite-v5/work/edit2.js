const fs=require("fs");
let h=fs.readFileSync("head.js","utf8");
h=h.replace(`  // --- cuencas (sombra cálida ceñida)
  P([[32, 26.4], [42.4, 26], [42.6, 27.8], [38, 29], [33, 28.8], [31.8, 27.6]], "e", T);
  P([[48, 26.4], [56.4, 26], [56.6, 27.8], [52.8, 28.8], [48.4, 28.6]], "e", T);`,
`  // --- sombra de párpado / cuenca (suave, sin máscara oscura)
  p.line(32.6, Y(27.2), 41.4, Y(26.8), "d", T);
  p.line(49, Y(27.2), 55.6, Y(26.8), "d", T);`);
h=h.replace(`    // parche de cuenca para asegurar contraste bajo los bloques
    P([[32, 27], [41.6, 26.4], [42, 30], [38, 32], [33, 31.6], [31.8, 29.4]], "e", T);
    P([[48.4, 27], [55.8, 26.4], [56.4, 30], [52.6, 31.6], [48.6, 31.4]], "e", T);
    paintBlock(p, EYE_NEAR, 32, 25 + oy);`,`    paintBlock(p, EYE_NEAR, 32, 25 + oy);`);
// borde inferior de ceja más cálido
h=h.replace('  p.line(32, Y(26.2), 42.6, Y(26), "o", T);','  p.line(32, Y(26.2), 42.6, Y(26), "d", T);');
h=h.replace('  p.line(47, Y(26), 60, Y(25.8), "o", T);','  p.line(47, Y(26), 60, Y(25.8), "d", T);');
fs.writeFileSync("head.js",h);
console.log("ok");
