// The one place pages get their data from. The portal runs on local demo data only:
// every request is answered by the demo router in demoMode.js, kept in localStorage.

import { demoRequest } from "./demoMode";
import { isRecord, readJson, removeKey, writeJson } from "../services/storage";

const TOKENS_KEY = "tadreeb-auth-v1";

export const getTokens = () => readJson(TOKENS_KEY, null, { accept: isRecord });

export function setTokens(tokens) {
  if (tokens) writeJson(TOKENS_KEY, tokens);
  else removeKey(TOKENS_KEY);
}

/** api("/applications/", {method: "POST", body: {...}}) → the demo answer. */
export async function api(path, options = {}) {
  const result = demoRequest(path, options);
  if (result !== null) return result;
  // A path the demo router does not know: an empty list for reads, a plain success for writes.
  return (options.method || "GET") === "GET" ? [] : { success: true, demo: true };
}

/** A list endpoint as one array (accepts plain arrays and {results} pages). */
export async function apiList(path) {
  const data = await api(path);
  return Array.isArray(data) ? data : data?.results || [];
}
