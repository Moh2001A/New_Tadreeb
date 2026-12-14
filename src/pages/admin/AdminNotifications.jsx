import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import AdminPageLayout from "../../components/admin/AdminPageLayout";
import NotificationList from "../../components/shared/NotificationList";
import { getOrganizations, ORGANIZATIONS_EVENT } from "./trainingOrganizationsStore";
import {
  getRoleNotifications,
  markAllRoleNotificationsRead,
  markRoleNotificationRead,
  subscribeRoleNotifications,
} from "../../services/roleNotifications";

const READ_KEY = "tadreeb-admin-notifications-read-v1";

function readIds() {
  try {
    const value = JSON.parse(localStorage.getItem(READ_KEY) || "[]");
    return new Set(Array.isArray(value) ? value : []);
  } catch {
    return new Set();
  }
}

export default function AdminNotifications() {
  const navigate = useNavigate();
  const [organizations, setOrganizations] = useState(() => getOrganizations());
  const [events, setEvents] = useState(() => getRoleNotifications("admin"));
  const [read, setRead] = useState(readIds);

  useEffect(() => {
    const refreshOrgs = () => setOrganizations(getOrganizations());
    window.addEventListener(ORGANIZATIONS_EVENT, refreshOrgs);
    const stop = subscribeRoleNotifications(() => setEvents(getRoleNotifications("admin")));
    return () => {
      window.removeEventListener(ORGANIZATIONS_EVENT, refreshOrgs);
      stop();
    };
  }, []);

  // System events (new proposals, uploaded forms, provider registrations...) plus a standing
  // reminder while training organizations wait for approval.
  const items = useMemo(() => {
    const list = events.map((item) => ({ ...item }));
    const pending = organizations.filter((item) => ["pending", "review", "renewal"].includes(item.status));
    if (pending.length) {
      const id = `pending-organizations-${pending.length}`;
      list.push({
        id,
        kind: "organization",
        target: "/admin/training-organizations",
        read: read.has(id),
        title: `${pending.length} ${pending.length === 1 ? "جهة بانتظار اعتمادك" : "جهات بانتظار اعتمادك"}`,
        message: pending
          .slice(0, 3)
          .map((item) => item.name)
          .join("، "),
        createdAt: pending[0]?.requestDate || "",
      });
    }
    return list.sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")));
  }, [events, organizations, read]);

  const remember = (ids) => {
    const next = new Set([...read, ...ids]);
    setRead(next);
    localStorage.setItem(READ_KEY, JSON.stringify([...next]));
  };

  const open = (item) => {
    if (item.id.startsWith("RN-")) markRoleNotificationRead(item.id);
    else remember([item.id]);
    if (item.target) navigate(item.target);
  };

  const markAll = () => {
    markAllRoleNotificationsRead("admin");
    remember(items.filter((item) => !item.id.startsWith("RN-")).map((item) => item.id));
  };

  return (
    <AdminPageLayout breadcrumb="الإشعارات">
      <div dir="rtl" className="space-y-5">
        <header>
          <h1 className="font-bold m-0 text-[24px] font-bold leading-[1.4] text-[#172033] sm:text-[28px]">الإشعارات</h1>
          <p className="mt-1 text-[12px] leading-6 text-[#64748B] sm:text-[13px]">
            آخر المستجدات التي تحتاج إلى متابعتك
          </p>
        </header>
        <NotificationList items={items} onOpen={open} onMarkAllRead={markAll} />
      </div>
    </AdminPageLayout>
  );
}
