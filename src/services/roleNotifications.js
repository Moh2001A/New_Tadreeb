// Notifications for the administration and the training providers (the student portal keeps its own
// notifications in the demo database). Every system event that concerns them is pushed here.
const KEY = "tadreeb-role-notifications-v1";
export const ROLE_NOTIFICATIONS_EVENT = "tadreeb-role-notifications-updated";

function readAll() {
  try {
    const value = JSON.parse(localStorage.getItem(KEY) || "[]");
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

function writeAll(items) {
  try {
    localStorage.setItem(KEY, JSON.stringify(items.slice(0, 300)));
  } catch {
    /* storage full */
  }
  window.dispatchEvent(new Event(ROLE_NOTIFICATIONS_EVENT));
}

/**
 * audience: "admin" | "provider". For a provider, organizationId picks the organization.
 * kind: request | form | evaluation | training | approval | message (used for the icon).
 */
export function pushRoleNotification({ audience, organizationId = "", title, message, kind = "request", target = "" }) {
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
  };
  writeAll([item, ...readAll()]);
  return item;
}

export function getRoleNotifications(audience, organizationId = "") {
  return readAll().filter(
    (item) =>
      item.audience === audience &&
      (audience !== "provider" || !item.organizationId || item.organizationId === String(organizationId)),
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
