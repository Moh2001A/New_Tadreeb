// The number on the bell in the portal header: unread notifications of the signed-in user.
import { readDemoDb } from "../api/demoMode";
import { subscribeRoleNotifications } from "./roleNotifications";

export const unreadNotificationCount = () => readDemoDb().notifications.filter((item) => !item.is_read).length;

/** Calls back whenever a notification is added or read, in this tab or another one. */
export const subscribeNotificationCount = subscribeRoleNotifications;
