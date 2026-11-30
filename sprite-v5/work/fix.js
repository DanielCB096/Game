const fs=require("fs");
let c=fs.readFileSync("art.js","utf8");
// eliminar copia duplicada: desde el primer EYE_NEAR hasta el segundo
const first=c.indexOf("const EYE_NEAR = [");
const second=c.indexOf("const EYE_NEAR = [", first+5);
if(second>first) c=c.slice(0,first)+c.slice(second);
fs.writeFileSync("art.js",c);
fs.writeFileSync("splice.js",`const fs=require("fs");
let c=fs.readFileSync("art.js","utf8");
const newHead=fs.readFileSync("head.js","utf8");
// quitar bloque previo de constantes de ojo si existe antes de paintHead
let a=c.indexOf("function paintHead(p, oy = 0, blink = false) {");
const dupe=c.indexOf("const EYE_NEAR = [");
if(dupe!==-1 && dupe<a) a=dupe;
const b=c.indexOf("/* ================================== CUERPO");
c=c.slice(0,a)+newHead+"\\n"+c.slice(b);
fs.writeFileSync("art.js",c);
console.log("spliced");
`);
console.log("dedup ok");
