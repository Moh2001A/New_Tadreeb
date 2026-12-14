// The one place pages get their data from. The portal runs on local demo data only:
// every request is answered by the demo router in demoMode.js, kept in localStorage.

import { demoRequest } from "./demoMode";

const TOKENS_KEY = "tadreeb-auth-v1";

export function getTokens() {
  try {
    return JSON.parse(localStorage.getItem(TOKENS_KEY) || "null");
  } catch {
    return null;
  }
}

export function setTokens(tokens) {
  try {
    if (tokens) localStorage.setItem(TOKENS_KEY, JSON.stringify(tokens));
    else localStorage.removeItem(TOKENS_KEY);
  } catch {
    // Storage blocked: the user stays logged in until the page reloads.
  }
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
