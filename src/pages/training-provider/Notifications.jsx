import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Page } from "./ProviderPageUI";
import NotificationList from "../../components/shared/NotificationList";
import {
  getRoleNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  subscribeRoleNotifications,
} from "../../services/roleNotifications";

// Same notifications page as the administration and the student portal.
export default function Notifications() {
  const navigate = useNavigate();
  const [items, setItems] = useState(() => getRoleNotifications("provider"));

  useEffect(() => subscribeRoleNotifications(() => setItems(getRoleNotifications("provider"))), []);

  const open = (item) => {
    markNotificationRead(item.id);
    if (item.target) navigate(item.target);
  };

  return (
    <Page title="الإشعارات" subtitle="تابع آخر المستجدات المتعلقة بطلبات التدريب والطلبة والاستمارات.">
      <NotificationList items={items} onOpen={open} onMarkAllRead={markAllNotificationsRead} />
    </Page>
  );
}
