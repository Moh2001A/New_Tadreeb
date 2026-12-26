// The one place that reads and writes the portal's browser storage.
//
// Every demo store goes through these helpers, so that:
//   - damaged or missing data falls back to a default instead of breaking a page,
//   - a full or blocked storage never crashes a page: writes report failure (or throw a clear
//     Arabic message where the caller asks for it),
//   - all demo data can be cleared in one step (resetDemoData).
//
// Values are parsed on every read on purpose. The whole demo database is ~20 KB and parses in
// well under a millisecond, and returning a fresh copy means a page can never change shared
// data by accident without saving it.

// Every key the portal writes starts with one of these (the workshops list uses "tadreeb_").
const APP_KEY_PREFIXES = ["tadreeb-", "tadreeb_", "cis-"];

export const STORAGE_FULL_MESSAGE =
  "تعذّر الحفظ لأن مساحة التخزين في المتصفح ممتلئة. جرّب ملفًا أصغر أو احذف بعض البيانات القديمة.";

function area(session) {
  try {
    return session ? window.sessionStorage : window.localStorage;
  } catch {
    return null; // storage disabled (privacy settings) or no window
  }
}

/** The raw string stored under `key`, or null. */
export function readText(key, { session = false } = {}) {
  try {
    return area(session)?.getItem(key) ?? null;
  } catch {
    return null;
  }
}

/** Store a string. Returns false when the browser refused (storage full or blocked). */
export function writeText(key, value, { session = false } = {}) {
  try {
    const store = area(session);
    if (!store) return false;
    store.setItem(key, String(value));
    return true;
  } catch {
    return false;
  }
}

export function removeKey(key, { session = false } = {}) {
  try {
    area(session)?.removeItem(key);
  } catch {
    /* nothing to remove */
  }
}

/** Remove every key that starts with `prefix`. */
export function removeKeysStarting(prefix) {
  try {
    Object.keys(window.localStorage)
      .filter((key) => key.startsWith(prefix))
      .forEach((key) => window.localStorage.removeItem(key));
  } catch {
    /* storage blocked */
  }
}

export const isList = (value) => Array.isArray(value);
export const isRecord = (value) => Boolean(value) && typeof value === "object" && !Array.isArray(value);

/**
 * The parsed JSON under `key`. Returns `fallback` when the key is missing, the JSON is damaged,
 * or `accept(value)` says the shape is wrong (e.g. accept: isList).
 */
export function readJson(key, fallback = null, { session = false, accept } = {}) {
  const raw = readText(key, { session });
  if (raw == null) return fallback;
  try {
    const value = JSON.parse(raw);
    if (value == null) return fallback;
    return accept && !accept(value) ? fallback : value;
  } catch {
    return fallback;
  }
}

/**
 * Save `value` as JSON and, when saved, fire the given window events so open pages refresh.
 * Returns true when saved. With `required: true` a failed save throws STORAGE_FULL_MESSAGE
 * instead, for callers that show the error to the user.
 */
export function writeJson(key, value, { session = false, events = [], required = false } = {}) {
  let saved = false;
  try {
    saved = writeText(key, JSON.stringify(value), { session });
  } catch {
    saved = false; // value could not be serialized
  }
  if (!saved) {
    if (required) throw new Error(STORAGE_FULL_MESSAGE);
    return false;
  }
  if (typeof window !== "undefined") events.forEach((name) => window.dispatchEvent(new Event(name)));
  return true;
}

/** Remove every key the portal owns (demo data, sessions, preferences) in both storages. */
export function resetDemoData() {
  for (const session of [false, true]) {
    const store = area(session);
    if (!store) continue;
    try {
      Object.keys(store)
        .filter((key) => APP_KEY_PREFIXES.some((prefix) => key.startsWith(prefix)))
        .forEach((key) => store.removeItem(key));
    } catch {
      /* storage blocked */
    }
  }
}
