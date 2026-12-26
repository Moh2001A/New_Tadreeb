// The signed-in account's notifications. The database writes them; here they are read and marked as read.
import { readDemoDb, writeDemoDb } from "../api/demoMode";
import { must, supabase } from "../api/supabase";
import { getCurrentUser } from "../api/auth";

const DATA_EVENT = "tadreeb-demo-data-changed";
const ROLE_OF = { student: "student", provider: "provider" };

/** audience: "admin" | "provider". Another account's portal gets nothing. */
export function getRoleNotifications(audience) {
  if ((ROLE_OF[getCurrentUser()?.role] || "admin") !== audience) return [];
  return readDemoDb().notifications.map((item) => ({
    id: `RN-${item.id}`,
    title: item.title,
    message: item.message,
    kind: item.kind,
    target: item.target_path,
    read: item.is_read,
    createdAt: item.created_at,
  }));
}

/** Marks the matching notifications as read here at once, then in the database. */
async function markRead(matches) {
  const ids = readDemoDb()
    .notifications.filter((item) => !item.is_read && matches(item))
    .map((item) => item.id);
  if (!ids.length) return;
  writeDemoDb({
    notifications: readDemoDb().notifications.map((item) =>
      ids.includes(item.id) ? { ...item, is_read: true } : item,
    ),
  });
  await must(supabase.from("notifications").update({ is_read: true }).in("id", ids));
}

export const markNotificationRead = (id) =>
  markRead((item) => String(item.id) === String(id).replace("RN-", "")).catch(() => {});
export const markAllNotificationsRead = () => markRead(() => true).catch(() => {});

export function subscribeRoleNotifications(callback) {
  window.addEventListener(DATA_EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(DATA_EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}
