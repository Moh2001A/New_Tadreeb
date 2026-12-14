import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Page } from "./ProviderPageUI";
import NotificationList from "../../components/shared/NotificationList";
import { getActiveProviderOrganizationId } from "../../services/providerOrganization";
import {
  getRoleNotifications,
  markAllRoleNotificationsRead,
  markRoleNotificationRead,
  subscribeRoleNotifications,
} from "../../services/roleNotifications";

// Same notifications page as the administration and the student portal.
export default function Notifications() {
  const navigate = useNavigate();
  const org = getActiveProviderOrganizationId();
  const [items, setItems] = useState(() => getRoleNotifications("provider", org));

  useEffect(() => subscribeRoleNotifications(() => setItems(getRoleNotifications("provider", org))), [org]);

  const open = (item) => {
    markRoleNotificationRead(item.id);
    if (item.target) navigate(item.target);
  };

  return (
    <Page title="الإشعارات" subtitle="تابع آخر المستجدات المتعلقة بطلبات التدريب والطلبة والاستمارات.">
      <NotificationList
        items={items}
        onOpen={open}
        onMarkAllRead={() => markAllRoleNotificationsRead("provider", org)}
      />
    </Page>
  );
}
