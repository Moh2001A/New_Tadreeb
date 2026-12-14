// The number on the bell in the portal header: unread notifications of the signed-in user.
import { getCurrentUser } from "../api/auth";
import { readDemoDb } from "../api/demoMode";
import { getActiveProviderOrganizationId } from "./providerOrganization";
import { getRoleNotifications, ROLE_NOTIFICATIONS_EVENT } from "./roleNotifications";

/** role: "student" | "provider" | "admin" (the portal the header belongs to). */
export function unreadNotificationCount(role) {
  try {
    if (role === "student") {
      const user = getCurrentUser();
      // Same scope as the student's notifications page: general ones plus those addressed to them.
      return (readDemoDb().notifications || []).filter(
        (item) => !item.is_read && (item.student == null || String(item.student) === String(user?.id)),
      ).length;
    }
    const list =
      role === "provider"
        ? getRoleNotifications("provider", getActiveProviderOrganizationId())
        : getRoleNotifications("admin");
    return list.filter((item) => !item.read).length;
  } catch {
    return 0;
  }
}

/** Calls back whenever a notification is added or read, in this tab or another one. */
export function subscribeNotificationCount(callback) {
  const events = ["tadreeb-demo-data-changed", ROLE_NOTIFICATIONS_EVENT, "storage"];
  events.forEach((name) => window.addEventListener(name, callback));
  return () => events.forEach((name) => window.removeEventListener(name, callback));
}
