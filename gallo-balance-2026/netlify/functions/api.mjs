// Función de Netlify: guarda las evaluaciones en Netlify Blobs.
import { getStore } from "@netlify/blobs";
import { handle } from "./lib.mjs";

export default async (req) => {
  const blobs = getStore({ name: "balance-2026", consistency: "strong" });
  const store = {
    get: (key) => blobs.get(key, { type: "json" }),
    set: (key, value) => blobs.setJSON(key, value),
  };
  return handle(req, store, process.env);
};

export const config = { path: "/api/*" };
