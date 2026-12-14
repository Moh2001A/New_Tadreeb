import { getActiveProviderOrganizationId } from "../../services/providerOrganization";
import { getRoleNotifications, subscribeRoleNotifications } from "../../services/roleNotifications";

// The provider dashboard's view of the system events pushed for the active organization
// (the same list the notifications page shows).
export function getProviderNotifications() {
  return getRoleNotifications("provider", getActiveProviderOrganizationId()).map((n) => ({
    id: n.id,
    title: n.title,
    description: n.message,
    kind: n.kind,
    read: n.read,
    path: n.target,
    time: n.createdAt ? new Date(n.createdAt).toLocaleString("ar-EG", { dateStyle: "medium", timeStyle: "short" }) : "",
  }));
}

export function subscribeProviderNotifications(callback) {
  if (typeof window === "undefined") return () => {};
  return subscribeRoleNotifications(callback);
}
