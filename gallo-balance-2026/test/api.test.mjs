import { test } from "node:test";
import assert from "node:assert/strict";
import { handle } from "../netlify/functions/lib.mjs";

const env = { CLAVE_SEBASTIAN: "clave-seba-1", CLAVE_GIAN: "clave-gian-1", CLAVE_DIEGO: "clave-diego-1" };
const mem = () => { const m = new Map(); return { m, get: async (k) => m.get(k) ?? null, set: async (k, v) => { m.set(k, v); } }; };
const auth = (pid, key) => ({ authorization: "Basic " + Buffer.from(pid + ":" + key).toString("base64") });
const req = (path, { method = "GET", headers = {}, body } = {}) =>
  new Request("https://x.test/api/" + path, { method, headers: { ...headers, ...(body ? { "content-type": "application/json" } : {}) }, body: body ? JSON.stringify(body) : undefined });
const call = async (store, path, opts, e = env) => { const r = await handle(req(path, opts), store, e); return { status: r.status, j: await r.json() }; };

test("rechaza clave incorrecta y perfil inexistente", async () => {
  const s = mem();
  assert.equal((await call(s, "yo", { headers: auth("gian", "mal") })).status, 401);
  assert.equal((await call(s, "yo", { headers: auth("otro", "clave-gian-1") })).status, 401);
  assert.equal((await call(s, "yo")).status, 401);
});

test("sin claves configuradas responde 503", async () => {
  const r = await call(mem(), "yo", { headers: auth("gian", "x") }, {});
  assert.equal(r.status, 503);
});

test("una clave corta no habilita el perfil", async () => {
  const r = await call(mem(), "yo", { headers: auth("gian", "corta") }, { ...env, CLAVE_GIAN: "corta" });
  assert.equal(r.status, 401);
});

test("cada uno ve solo su espacio privado", async () => {
  const s = mem();
  const doc = { savedAt: 5, data: "{\"x\":1}" };
  assert.equal((await call(s, "espacio", { method: "PUT", headers: auth("gian", "clave-gian-1"), body: doc })).status, 200);
  assert.deepEqual((await call(s, "espacio", { headers: auth("gian", "clave-gian-1") })).j.doc, doc);
  assert.equal((await call(s, "espacio", { headers: auth("diego", "clave-diego-1") })).j.doc, null);
});

test("entregas: solo la propia, el consolidado lo publica cualquiera, todos leen", async () => {
  const s = mem();
  const e = { at: 1, data: "{}" };
  assert.equal((await call(s, "entregas/diego", { method: "PUT", headers: auth("gian", "clave-gian-1"), body: e })).status, 403);
  assert.equal((await call(s, "entregas/gian", { method: "PUT", headers: auth("gian", "clave-gian-1"), body: e })).status, 200);
  assert.equal((await call(s, "entregas/consolidado", { method: "PUT", headers: auth("diego", "clave-diego-1"), body: e })).status, 200);
  const r = await call(s, "entregas/gian", { headers: auth("sebastian", "clave-seba-1") });
  assert.equal(r.j.doc.data, "{}");
  assert.equal(r.j.doc.por, "gian");
});

test("valida el formato", async () => {
  const s = mem();
  assert.equal((await call(s, "espacio", { method: "PUT", headers: auth("gian", "clave-gian-1"), body: { data: 1 } })).status, 400);
  assert.equal((await call(s, "entregas/nadie", { headers: auth("gian", "clave-gian-1") })).status, 404);
});
