// Notifications for the administration and the training providers (the student portal keeps its own
// notifications in the demo database). Every system event that concerns them is pushed here.
import { isList, readJson, writeJson } from "./storage";
const KEY = "tadreeb-role-notifications-v1";
export const ROLE_NOTIFICATIONS_EVENT = "tadreeb-role-notifications-updated";

const readAll = () => readJson(KEY, [], { accept: isList });
// Notifications are best effort: a full storage must never block the action that raised them.
const writeAll = (items) => writeJson(KEY, items.slice(0, 300), { events: [ROLE_NOTIFICATIONS_EVENT] });

/**
 * audience: "admin" | "provider". For a provider, organizationId picks the organization.
 * kind: request | form | evaluation | training | approval | message (used for the icon).
 */
// `ref` links a notification to what it is about (e.g. a chat message id) so it can be updated later.
export function pushRoleNotification({
  audience,
  organizationId = "",
  title,
  message,
  kind = "request",
  target = "",
  ref = "",
}) {
  if (!audience || !title) return;
  const item = {
    id: `RN-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    audience,
    organizationId: String(organizationId || ""),
    title,
    message: message || "",
    kind,
    target,
    read: false,
    createdAt: new Date().toISOString(),
    ...(ref ? { ref } : {}),
  };
  writeAll([item, ...readAll()]);
  return item;
}

/** Delete the notifications of one organization that match. */
export function removeProviderNotifications(organizationId, matches) {
  const all = readAll();
  const kept = all.filter(
    (item) => !(item.audience === "provider" && item.organizationId === String(organizationId) && matches(item)),
  );
  if (kept.length !== all.length) writeAll(kept);
}

// Providers are not told about withdrawals; notifications saved before that rule stay hidden.
const WITHDRAWAL_TITLES = ["انسحب طالب من التدريب", "سحب طالب طلبه"];

/** Replace the text of the notifications created with this `ref`. */
export function updateRoleNotificationsByRef(ref, message) {
  const all = readAll();
  if (!all.some((item) => item.ref === ref && item.message !== message)) return;
  writeAll(all.map((item) => (item.ref === ref ? { ...item, message } : item)));
}

export function getRoleNotifications(audience, organizationId = "") {
  return readAll().filter(
    (item) =>
      item.audience === audience &&
      (audience !== "provider" ||
        ((!item.organizationId || item.organizationId === String(organizationId)) &&
          !WITHDRAWAL_TITLES.includes(item.title))),
  );
}

export function markRoleNotificationRead(id) {
  writeAll(readAll().map((item) => (item.id === id ? { ...item, read: true } : item)));
}

export function markAllRoleNotificationsRead(audience, organizationId = "") {
  const mine = new Set(getRoleNotifications(audience, organizationId).map((item) => item.id));
  writeAll(readAll().map((item) => (mine.has(item.id) ? { ...item, read: true } : item)));
}

export function subscribeRoleNotifications(callback) {
  const handler = () => callback();
  window.addEventListener(ROLE_NOTIFICATIONS_EVENT, handler);
  window.addEventListener("storage", handler);
  return () => {
    window.removeEventListener(ROLE_NOTIFICATIONS_EVENT, handler);
    window.removeEventListener("storage", handler);
  };
}
