import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Bell, CheckCheck, MessageSquare, Building2, ClipboardCheck,
  ChevronLeft, Clock3, FileText, Info,
} from "lucide-react";
import AdminPageLayout from "../../components/admin/AdminPageLayout";
import { getOrganizations, ORGANIZATIONS_EVENT } from "./trainingOrganizationsStore";
import {
  getExternalTrainingRequests,
  EXTERNAL_TRAINING_REQUESTS_EVENT,
} from "../../services/externalTrainingRequestsStore";

const READ_KEY = "tadreeb-admin-notifications-read-v1";

function readIds() {
  try {
    const value = JSON.parse(localStorage.getItem(READ_KEY) || "[]");
    return new Set(Array.isArray(value) ? value : []);
  } catch {
    return new Set();
  }
}

function makeNotifications(organizations, requests) {
  const items = [];
  const newestRequest = requests[0];
  if (newestRequest) {
    items.push({
      id: `form-${newestRequest.id}`,
      title: "استمارة واردة جديدة",
      description: `أرسل ${newestRequest.studentName || "أحد الطلبة"} استمارة طلب تدريب لدى ${newestRequest.organizationName || newestRequest.organization || "جهة تدريب"}`,
      time: newestRequest.createdAt,
      label: "استمارة",
      icon: FileText,
      iconStyle: "bg-[#E8EEF9] text-[#103B9B]",
      target: "/admin/external-training-requests",
    });
  }

  const pending = organizations.filter((item) => ["pending", "review", "renewal"].includes(item.status));
  if (pending.length) {
    items.push({
      id: "pending-organizations",
      title: `${pending.length} ${pending.length === 1 ? "جهة بانتظار اعتمادك" : "جهات بانتظار اعتمادك"}`,
      description: pending.slice(0, 2).map((item) => item.name).join("، "),
      time: pending[0]?.requestDate,
      label: "اعتماد جهات",
      icon: Building2,
      iconStyle: "bg-[#FFF0D9] text-[#B54708]",
      target: "/admin/approvals/training-providers",
    });
  }

  const pendingForms = requests.filter((item) => !["approved", "rejected"].includes(item.status));
  if (pendingForms.length > 1) {
    items.push({
      id: "pending-forms",
      title: "استمارات تحتاج إلى مراجعة",
      description: `لديك ${pendingForms.length} استمارات واردة من الطلبة بانتظار المراجعة`,
      time: pendingForms[0]?.createdAt,
      label: "مراجعة",
      icon: ClipboardCheck,
      iconStyle: "bg-[#DDF6FF] text-[#08759B]",
      target: "/admin/external-training-requests",
    });
  }

  return items;
}

function formatTime(value) {
  if (!value) return "بانتظار المراجعة";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleString("ar-EG", { dateStyle: "medium", timeStyle: "short" });
}

export default function AdminNotifications() {
  const navigate = useNavigate();
  const [organizations, setOrganizations] = useState(() => getOrganizations());
  const [requests, setRequests] = useState(() => getExternalTrainingRequests());
  const [read, setRead] = useState(readIds);
  const [filter, setFilter] = useState("all");

  useEffect(() => {
    const refresh = () => setOrganizations(getOrganizations());
    window.addEventListener(ORGANIZATIONS_EVENT, refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener(ORGANIZATIONS_EVENT, refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);

  useEffect(() => {
    const refresh = () => setRequests(getExternalTrainingRequests());
    window.addEventListener(EXTERNAL_TRAINING_REQUESTS_EVENT, refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener(EXTERNAL_TRAINING_REQUESTS_EVENT, refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);

  const notifications = useMemo(
    () => makeNotifications(organizations, requests).map((item) => ({ ...item, read: read.has(item.id) })),
    [organizations, requests, read]
  );
  const unreadCount = notifications.filter((item) => !item.read).length;
  const visible = filter === "unread" ? notifications.filter((item) => !item.read) : notifications;

  const markAllRead = () => {
    const next = new Set(notifications.map((item) => item.id));
    setRead(next);
    localStorage.setItem(READ_KEY, JSON.stringify([...next]));
  };

  const openItem = (item) => {
    const next = new Set(read);
    next.add(item.id);
    setRead(next);
    localStorage.setItem(READ_KEY, JSON.stringify([...next]));
    navigate(item.target);
  };

  return (
    <AdminPageLayout breadcrumb="الإشعارات">
      <div dir="rtl" className="space-y-5">
        <header>
          <h1 className="m-0 text-[25px] font-bold text-[#17233B] sm:text-[28px]">الإشعارات</h1>
          <p className="mt-1 text-[12px] leading-6 text-[#64748B] sm:text-[13px]">آخر المستجدات التي تحتاج إلى متابعتك</p>
        </header>

        <section className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={() => setFilter("all")}
              className={`h-[40px] rounded-[8px] border px-4 text-[12px] font-semibold transition ${filter === "all" ? "border-[#103B9B] bg-[#103B9B] text-white" : "border-[#D8E0EA] bg-white text-[#334155] hover:bg-[#F8FAFC]"}`}>الكل</button>
            <button type="button" onClick={() => setFilter("unread")}
              className={`inline-flex h-[40px] items-center gap-2 rounded-[8px] border px-4 text-[12px] font-semibold transition ${filter === "unread" ? "border-[#103B9B] bg-[#EEF3FF] text-[#103B9B]" : "border-[#D8E0EA] bg-white text-[#334155] hover:bg-[#F8FAFC]"}`}>
              غير المقروءة
              {unreadCount > 0 && <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[#F97316] px-1 text-[10px] text-white">{unreadCount}</span>}
            </button>
          </div>
          <button type="button" onClick={markAllRead} disabled={!unreadCount}
            className="inline-flex h-[38px] items-center gap-2 rounded-[8px] border border-[#D8E0EA] bg-white px-3 text-[11px] font-semibold text-[#103B9B] transition hover:bg-[#EEF3FF] disabled:cursor-not-allowed disabled:opacity-40">
            <CheckCheck size={15}/>تحديد الكل كمقروء
          </button>
        </section>

        <section className="space-y-4">
          {visible.length ? visible.map((item) => {
            const Icon = item.icon;
            return (
              <article key={item.id} className={`flex flex-col gap-4 rounded-[13px] border bg-white p-4 transition sm:flex-row sm:items-center sm:justify-between sm:p-5 ${item.read ? "border-[#E2E8F0]" : "border-[#D5E1F2] shadow-[0_1px_3px_rgba(15,23,42,.04)]"}`}>
                <div className="flex min-w-0 flex-1 items-start">
                  <div className="min-w-0 text-right">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="m-0 text-[13px] font-bold text-[#243247]">{item.title}</h2>
                      {!item.read && <span className="h-2 w-2 rounded-full bg-[#F97316]" aria-label="غير مقروء" />}
                    </div>
                    <p className="mb-0 mt-1 text-[12px] leading-6 text-[#64748B]">{item.description}</p>
                    <span className="mt-2 inline-flex items-center gap-1 text-[10px] text-[#94A3B8]"><Clock3 size={12}/>{formatTime(item.time)}</span>
                  </div>
                </div>
                <button type="button" onClick={() => openItem(item)} className="inline-flex h-[39px] shrink-0 items-center justify-center gap-2 self-start rounded-[8px] border border-[#103B9B] px-4 text-[11px] font-semibold text-[#103B9B] transition hover:bg-[#EEF3FF] sm:self-center">{item.id.startsWith("form-") ? "فتح الاستمارة" : "عرض الجهات"}<ChevronLeft size={15}/></button>
              </article>
            );
          }) : (
            <div className="rounded-[13px] border border-[#E2E8F0] bg-white px-5 py-14 text-center">
              <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#EEF3FF] text-[#103B9B]"><Bell size={22}/></span>
              <h2 className="mb-1 mt-4 text-[15px] font-bold text-[#263449]">لا توجد إشعارات</h2>
              <p className="m-0 text-[12px] text-[#94A3B8]">{filter === "unread" ? "جميع الإشعارات مقروءة." : "ستظهر هنا التحديثات والطلبات الجديدة عند ورودها."}</p>
            </div>
          )}
        </section>
      </div>
    </AdminPageLayout>
  );
}
