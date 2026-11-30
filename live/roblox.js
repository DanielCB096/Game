/**
 * Resuelve el avatar público de Roblox de un usuario.
 * APIs públicas, caché positiva 1 h, negativa 5 min y cola de 1 req/s.
 */
const positive = new Map();
const negative = new Map();
let chain = Promise.resolve();
let last = 0;

function enqueue(fn) {
  const run = chain.then(async () => {
    const wait = Math.max(0, 600 - (Date.now() - last));
    if (wait) await new Promise((r) => setTimeout(r, wait));
    last = Date.now();
    return fn();
  });
  chain = run.catch(() => {});
  return run;
}

async function fetchJson(url, options) {
  const res = await fetch(url, { ...options, signal: AbortSignal.timeout(5000) });
  if (!res.ok) throw new Error(`Roblox ${res.status}`);
  return res.json();
}

export async function resolveRoblox(username) {
  const key = String(username || "").trim().toLowerCase();
  if (!key || !/^[a-z0-9_]{3,20}$/.test(key)) return null;

  if (positive.has(key)) return positive.get(key);
  const neg = negative.get(key);
  if (neg && Date.now() - neg < 300000) return null;

  const promise = enqueue(async () => {
    const users = await fetchJson("https://users.roblox.com/v1/usernames/users", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ usernames: [key], excludeBannedUsers: true }),
    });
    const user = users.data?.[0];
    if (!user) return null;

    // La miniatura es opcional: si la API la limita, el avatar 3D igual se puede cargar.
    let thumb = null;
    try {
      const thumbs = await fetchJson(
        `https://thumbnails.roblox.com/v1/users/avatar?userIds=${user.id}&size=420x420&format=Png&isCircular=false`
      );
      thumb = thumbs.data?.[0];
    } catch (e) {
      console.warn("[roblox] sin miniatura para", key, e.message);
    }

    return {
      id: String(user.id),
      username: user.name,
      displayName: user.displayName || user.name,
      image: thumb && thumb.state === "Completed" ? thumb.imageUrl || "" : "",
    };
  })
    .then((value) => {
      if (value) positive.set(key, value);
      else negative.set(key, Date.now());
      return value;
    })
    .catch((e) => {
      console.error("[roblox] no se pudo resolver", key, e.message);
      negative.set(key, Date.now());
      return null;
    });

  return promise;
}
