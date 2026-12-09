// Lógica del servidor, separada de Netlify para poder probarla sin conexión.
import { timingSafeEqual, createHash } from "node:crypto";

export const PEOPLE = ["sebastian", "gian", "diego"];
const MAX_BYTES = 5_000_000;
const MIN_KEY = 8;

const json = (o, status = 200) =>
  new Response(JSON.stringify(o), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });

const keyOf = (env, pid) => String(env["CLAVE_" + pid.toUpperCase()] || "");
const digest = (s) => createHash("sha256").update(s, "utf8").digest();
const same = (a, b) => timingSafeEqual(digest(a), digest(b));

function who(req, env) {
  const h = req.headers.get("authorization") || "";
  if (!h.startsWith("Basic ")) return null;
  let raw = "";
  try { raw = Buffer.from(h.slice(6), "base64").toString("utf8"); } catch { return null; }
  const i = raw.indexOf(":");
  if (i < 0) return null;
  const pid = raw.slice(0, i), pass = raw.slice(i + 1);
  if (!PEOPLE.includes(pid)) return null;
  const k = keyOf(env, pid);
  if (k.length < MIN_KEY) return null;
  return same(pass, k) ? pid : null;
}

async function body(req, check) {
  const t = await req.text();
  if (t.length > MAX_BYTES) return { err: json({ error: "El contenido supera el tamaño permitido." }, 413) };
  let o;
  try { o = JSON.parse(t); } catch { return { err: json({ error: "El contenido no es JSON válido." }, 400) }; }
  if (!check(o)) return { err: json({ error: "Formato no válido." }, 400) };
  return { o };
}

const wsOk = (o) => o && typeof o.savedAt === "number" && typeof o.data === "string";
const entOk = (o) => o && typeof o.at === "number" && typeof o.data === "string";

// store: { get(key) -> objeto | null, set(key, objeto) }
export async function handle(req, store, env) {
  const path = new URL(req.url).pathname.replace(/^\/api\/?/, "").replace(/\/$/, "");
  const configured = PEOPLE.filter((p) => keyOf(env, p).length >= MIN_KEY);

  if (path === "estado" && req.method === "GET") return json({ ok: true, configurados: configured });
  if (!configured.length)
    return json({ error: "El servidor todavía no tiene claves configuradas (variables CLAVE_SEBASTIAN, CLAVE_GIAN y CLAVE_DIEGO)." }, 503);

  const pid = who(req, env);
  if (!pid) {
    await new Promise((r) => setTimeout(r, 500));
    return json({ error: "Perfil o clave incorrectos." }, 401);
  }

  if (path === "yo" && req.method === "GET") return json({ pid });

  if (path === "espacio") {
    const key = "espacio/" + pid;
    if (req.method === "GET") return json({ doc: (await store.get(key)) || null });
    if (req.method === "PUT") {
      const { o, err } = await body(req, wsOk);
      if (err) return err;
      await store.set(key, { savedAt: o.savedAt, data: o.data });
      return json({ ok: true });
    }
  }

  const m = path.match(/^entregas\/(sebastian|gian|diego|consolidado)$/);
  if (m) {
    const id = m[1], key = "entregas/" + id;
    if (req.method === "GET") return json({ doc: (await store.get(key)) || null });
    if (req.method === "PUT") {
      if (id !== pid && id !== "consolidado") return json({ error: "Solo podés entregar tu propia evaluación." }, 403);
      const { o, err } = await body(req, entOk);
      if (err) return err;
      await store.set(key, { at: o.at, data: o.data, por: pid });
      return json({ ok: true });
    }
  }

  return json({ error: "No encontrado." }, 404);
}
