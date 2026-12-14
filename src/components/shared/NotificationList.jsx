import { useState } from "react";
import {
  ArrowLeft,
  BadgeCheck,
  Bell,
  Building2,
  CalendarCheck,
  CheckCheck,
  ClipboardCheck,
  Clock3,
  FileText,
  Inbox,
  MessageSquare,
  Star,
} from "lucide-react";

const VISUALS = {
  request: [Inbox, "bg-[#EEF4FF] text-[#09379A]", "طلب تدريب"],
  form: [FileText, "bg-[#E8EEF9] text-[#103B9B]", "استمارة"],
  evaluation: [Star, "bg-[#FFF0D9] text-[#B54708]", "تقييم"],
  training: [CalendarCheck, "bg-[#ECFEFF] text-[#0891B2]", "تدريب"],
  approval: [BadgeCheck, "bg-[#DCFCE7] text-[#15803D]", "اعتماد"],
  organization: [Building2, "bg-[#FFF0D9] text-[#B54708]", "اعتماد جهات"],
  review: [ClipboardCheck, "bg-[#DDF6FF] text-[#08759B]", "مراجعة"],
  message: [MessageSquare, "bg-[#EEF3FF] text-[#103B9B]", "رسالة"],
};

function formatTime(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleString("ar-EG", { dateStyle: "medium", timeStyle: "short" });
}

/**
 * The notifications list shared by the administration and the training providers
 * (same look as the student page). The whole card opens the notification.
 * items: [{ id, title, message, kind, target, read, createdAt }]
 */
export default function NotificationList({ items, onOpen, onMarkAllRead }) {
  const [filter, setFilter] = useState("all");
  const unread = items.filter((item) => !item.read).length;
  const visible = filter === "unread" ? items.filter((item) => !item.read) : items;

  return (
    <div dir="rtl" className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setFilter("all")}
            className={`h-[42px] rounded-[9px] px-5 text-[12px] font-semibold transition ${filter === "all" ? "bg-[#103B9B] text-white" : "border border-[#103B9B] bg-white text-[#103B9B] hover:bg-[#EEF3FF]"}`}
          >
            الكل
          </button>
          <button
            type="button"
            onClick={() => setFilter("unread")}
            className={`inline-flex h-[42px] items-center gap-2 rounded-[9px] px-5 text-[12px] font-semibold transition ${filter === "unread" ? "bg-[#103B9B] text-white" : "border border-[#103B9B] bg-white text-[#103B9B] hover:bg-[#EEF3FF]"}`}
          >
            غير مقروءة
            {unread > 0 && (
              <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[#F97316] px-1.5 text-[10px] text-white">
                {unread}
              </span>
            )}
          </button>
        </div>
        <button
          type="button"
          onClick={onMarkAllRead}
          disabled={!unread}
          className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#103B9B] disabled:cursor-not-allowed disabled:opacity-40"
        >
          <CheckCheck size={16} /> تحديد الكل كمقروء
        </button>
      </div>

      <section className="space-y-3">
        {visible.length ? (
          visible.map((item) => {
            const [Icon, iconStyle, label] = VISUALS[item.kind] || VISUALS.request;
            const open = () => onOpen(item);
            return (
              <article
                key={item.id}
                role="button"
                tabIndex={0}
                onClick={open}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    open();
                  }
                }}
                aria-label={`فتح ${item.title}`}
                className={`group flex cursor-pointer items-center gap-4 rounded-[14px] border bg-white p-4 transition-all duration-200 hover:border-[#B9CCF2] hover:bg-[#F5F8FF] hover:shadow-[0_6px_18px_rgba(9,55,154,0.10)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#09379A]/40 sm:p-5 ${item.read ? "border-[#E2E8F0]" : "border-[#D5E1F2] shadow-[0_2px_7px_rgba(15,23,42,0.04)]"}`}
              >
                <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-[12px] ${iconStyle}`}>
                  <Icon size={22} />
                </span>
                <div className="min-w-0 flex-1 text-right">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="m-0 text-[14px] font-bold text-[#172033]">{item.title}</h2>
                    {!item.read && <span className="h-2 w-2 rounded-full bg-[#F97316]" aria-label="غير مقروء" />}
                  </div>
                  {item.message && <p className="mb-0 mt-1 text-[12px] leading-6 text-[#64748B]">{item.message}</p>}
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-[#94A3B8]">
                    <span className="rounded-md bg-[#EEF3FF] px-2 py-0.5 font-semibold text-[#103B9B]">
                      {item.label || label}
                    </span>
                    {item.createdAt && (
                      <span className="inline-flex items-center gap-1">
                        <Clock3 size={12} />
                        {formatTime(item.createdAt)}
                      </span>
                    )}
                  </div>
                </div>
                <span
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[#64748B] transition group-hover:text-[#09379A]"
                  aria-hidden="true"
                >
                  <ArrowLeft size={18} strokeWidth={1.7} />
                </span>
              </article>
            );
          })
        ) : (
          <div className="rounded-[14px] border border-[#E2E8F0] bg-white px-5 py-14 text-center">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#EEF3FF] text-[#103B9B]">
              <Bell size={22} />
            </span>
            <h2 className="mb-1 mt-4 text-[15px] font-bold text-[#263449]">لا توجد إشعارات</h2>
            <p className="m-0 text-[12px] text-[#94A3B8]">
              {filter === "unread" ? "جميع الإشعارات مقروءة." : "ستظهر هنا التحديثات والطلبات الجديدة عند ورودها."}
            </p>
          </div>
        )}
      </section>
    </div>
  );
}
