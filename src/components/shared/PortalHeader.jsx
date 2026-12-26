import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import { Bell, ChevronDown, Menu, Building2, LogOut, Mail, RotateCcw, UserRound } from "lucide-react";
import { CHAT_EVENT as MESSAGES_EVENT, unreadChatCount as getUnreadMessageCount } from "../../services/chatStore";
import { logout as endSession } from "../../api/auth";
import { resetDemoData } from "../../services/storage";
import { subscribeNotificationCount, unreadNotificationCount } from "../../services/notificationCount";

export default function PortalHeader({
  role = "student",
  name,
  subtitle,
  initials,
  avatar,
  toggleEvent,
  logoutPath,
  onLogout,
  onUnavailable,
  onMenu,
  children,
}) {
  const navigate = useNavigate();
  const [panel, setPanel] = useState("");
  const [confirmReset, setConfirmReset] = useState(false);
  const [unreadMessages, setUnreadMessages] = useState(() => getUnreadMessageCount());
  const [unreadNotifications, setUnreadNotifications] = useState(() => unreadNotificationCount(role));
  const wrap = useRef(null);

  useEffect(() => {
    const refresh = () => setUnreadMessages(getUnreadMessageCount());
    refresh();
    window.addEventListener(MESSAGES_EVENT, refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener(MESSAGES_EVENT, refresh);
      window.removeEventListener("storage", refresh);
    };
  }, [role]);

  // The bell shows how many notifications are unread; they are read on the notifications page.
  useEffect(() => {
    const refresh = () => setUnreadNotifications(unreadNotificationCount(role));
    refresh();
    return subscribeNotificationCount(refresh);
  }, [role]);

  useEffect(() => {
    const close = (event) => {
      if (wrap.current && !wrap.current.contains(event.target)) setPanel("");
    };
    const escape = (event) => {
      if (event.key === "Escape") setPanel("");
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", escape);
    };
  }, []);

  const routeFor = (label) => {
    const prefix = role === "provider" ? "/training-provider" : role === "admin" ? "/admin" : "/student";
    if (label === "الملف الشخصي" || label === "ملف الجهة") return `${prefix}/profile`;
    if (label === "الإشعارات" || label === "تفاصيل الإشعار")
      return role === "admin" ? "/admin/notifications" : `${prefix}/notifications`;
    return null;
  };
  const goTo = (label) => {
    setPanel("");
    const path = routeFor(label);
    if (path) navigate(path);
    else onUnavailable?.(label);
  };
  const logout = () => {
    setPanel("");
    endSession();
    if (onLogout) onLogout();
    else
      navigate(
        logoutPath ||
          (role === "provider" ? "/training-provider/login" : role === "admin" ? "/admin/login" : "/student/login"),
        { replace: true },
      );
  };

  // Clears every demo change (applications, forms, messages, notifications, accounts) in this
  // browser and reloads from the home page, so the demo starts again from its initial data.
  const resetDemo = async () => {
    await endSession();
    resetDemoData();
    window.location.assign("/");
  };

  const menuItems = [
    ...(role === "provider" ? [["ملف الجهة", Building2]] : []),
    ...(role === "student" ? [["الملف الشخصي", UserRound]] : []),
    ["إعادة ضبط بيانات العرض", RotateCcw],
    ["تسجيل الخروج", LogOut],
  ];

  return (
    <header
      dir="ltr"
      className="relative z-30 flex h-[72px] w-full shrink-0 items-center bg-white px-4 shadow-[0_1px_4px_rgba(0,0,0,0.16)] sm:px-6 lg:px-[43px]"
    >
      <div ref={wrap} className="relative flex min-w-0 items-center">
        <button
          type="button"
          onClick={() => setPanel((v) => (v === "user" ? "" : "user"))}
          aria-expanded={panel === "user"}
          aria-label="قائمة الحساب"
          className="flex min-w-0 shrink-0 items-center text-left"
        >
          {role === "provider" ? (
            <span className="flex h-[40px] w-[40px] shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#103B9B]/15 bg-[#103B9B]/10 text-[#103B9B]">
              {avatar ? (
                <img src={avatar} alt="" className="h-full w-full object-cover" />
              ) : (
                <Building2 size={22} strokeWidth={1.8} aria-hidden="true" />
              )}
            </span>
          ) : (
            <span className="flex h-[40px] w-[40px] shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#103B9B]/20 bg-[#103B9B]/10 font-['Cairo'] text-[14px] font-semibold text-[#103B9B]">
              {avatar ? <img src={avatar} alt="" className="h-full w-full object-cover" /> : initials}
            </span>
          )}
          {/* On phones a long name would push the icons out: it moves into the account menu. */}
          <ChevronDown
            size={16}
            aria-hidden="true"
            className={`ml-[6px] shrink-0 text-[#64748B] transition-transform sm:hidden ${
              panel === "user" ? "rotate-180" : ""
            }`}
          />
          <span dir="rtl" className="ml-[16px] mr-0 min-w-0 shrink-0 text-right font-['Cairo'] max-sm:hidden">
            <span className="block whitespace-nowrap text-[14px] font-semibold leading-[18px] text-[#172033]">
              {name}
            </span>
            <span className="mt-[2px] block max-w-[245px] truncate text-[12px] leading-[14px] text-[#64748B]">
              {subtitle}
            </span>
          </span>
        </button>
        <span className="ml-[16px] mr-[15px] h-[32px] w-px shrink-0 bg-[#E2E8F0]" />
        <button
          type="button"
          aria-label={`الإشعارات${unreadNotifications ? `، ${unreadNotifications} غير مقروءة` : ""}`}
          onClick={() => {
            setPanel("");
            const prefix = role === "provider" ? "/training-provider" : role === "admin" ? "/admin" : "/student";
            navigate(role === "admin" ? "/admin/notifications" : `${prefix}/notifications`);
          }}
          className="relative flex h-[40px] w-[40px] shrink-0 items-center justify-center rounded-lg text-[#475569] transition hover:bg-[#F8FAFC] hover:text-[#103B9B]"
        >
          <Bell size={20} strokeWidth={1.8} />
          {unreadNotifications > 0 && (
            <span className="absolute left-[19px] top-[3px] flex h-[17px] min-w-[17px] items-center justify-center rounded-full bg-[#FF713D] px-1 text-[11px] font-bold leading-none text-white">
              {unreadNotifications > 99 ? "99+" : unreadNotifications}
            </span>
          )}
        </button>
        {role === "student" && (
          <button
            type="button"
            aria-label={`الرسائل${unreadMessages ? `، ${unreadMessages} غير مقروءة` : ""}`}
            onClick={() => {
              setPanel("");
              navigate("/student/messages");
            }}
            className="relative ml-[8px] flex h-[40px] w-[40px] shrink-0 items-center justify-center rounded-lg text-[#475569] transition hover:bg-[#F8FAFC] hover:text-[#103B9B]"
          >
            <Mail size={20} strokeWidth={1.8} />
            {unreadMessages > 0 && (
              <span className="absolute left-[19px] top-[3px] flex h-[17px] min-w-[17px] items-center justify-center rounded-full bg-[#FF713D] px-1 text-[11px] font-bold leading-none text-white">
                {unreadMessages > 99 ? "99+" : unreadMessages}
              </span>
            )}
          </button>
        )}
        {(role === "admin" || role === "provider") && (
          <button
            type="button"
            aria-label="الرسائل"
            onClick={() => {
              setPanel("");
              navigate(role === "provider" ? "/training-provider/messages" : "/admin/messages");
            }}
            className="relative ml-[8px] flex h-[40px] w-[40px] shrink-0 items-center justify-center rounded-lg text-[#475569] transition hover:bg-[#F8FAFC] hover:text-[#103B9B]"
          >
            <Mail size={20} strokeWidth={1.8} />
            {unreadMessages > 0 && (
              <span className="absolute left-[19px] top-[3px] flex h-[17px] min-w-[17px] items-center justify-center rounded-full bg-[#FF713D] px-1 text-[11px] font-bold leading-none text-white">
                {unreadMessages > 99 ? "99+" : unreadMessages}
              </span>
            )}
          </button>
        )}
        {panel === "user" && (
          <div
            dir="rtl"
            className="absolute left-0 top-[52px] z-50 w-[226px] rounded-xl border border-[#E0E7F2] bg-white p-2 text-right shadow-xl"
          >
            <div className="mb-1 border-b border-[#E0E7F2] px-3 pb-3 pt-2 font-['Cairo'] sm:hidden">
              <p className="m-0 text-[13px] font-semibold leading-6 text-[#172033] [overflow-wrap:anywhere]">{name}</p>
              <p className="m-0 text-[12px] leading-5 text-[#64748B]">{subtitle}</p>
            </div>
            {menuItems.map(([label, Icon]) => (
              <button
                key={label}
                type="button"
                onClick={() => {
                  setPanel("");
                  if (label === "تسجيل الخروج") logout();
                  else if (Icon === RotateCcw) setConfirmReset(true);
                  else goTo(label);
                }}
                className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-[13px] text-[#172033] hover:bg-[#F8FAFC]"
              >
                <Icon size={17} />
                {label}
              </button>
            ))}
          </div>
        )}
      </div>
      {/* Page-wide controls (the student's course switch), where the header has room for them. */}
      {children && <div className="ml-auto hidden shrink-0 pl-6 xl:block">{children}</div>}
      <button
        type="button"
        aria-label="فتح القائمة"
        onClick={() => (onMenu ? onMenu() : window.dispatchEvent(new Event(toggleEvent)))}
        className="ml-auto hidden h-[42px] w-[42px] shrink-0 cursor-pointer items-center justify-center rounded-lg border border-[#E2E8F0] bg-white text-[#103B9B] transition hover:border-[#C8D5E7] hover:bg-[#F8FAFC] active:scale-[0.97] max-lg:flex"
      >
        <Menu size={22} strokeWidth={1.8} />
      </button>
      {confirmReset &&
        createPortal(
          <div
            className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-950/45 p-4"
            onMouseDown={(e) => e.target === e.currentTarget && setConfirmReset(false)}
          >
            <div
              dir="rtl"
              role="alertdialog"
              aria-modal="true"
              aria-labelledby="reset-demo-title"
              className="w-full max-w-md rounded-2xl bg-white p-6 text-right font-['Cairo'] shadow-2xl"
            >
              <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-amber-50 text-amber-600">
                <RotateCcw size={22} />
              </div>
              <h2 id="reset-demo-title" className="text-lg font-bold text-[#172033]">
                إعادة ضبط بيانات العرض؟
              </h2>
              <p className="mt-2 text-[13px] leading-6 text-[#64748B]">
                سيُحذف من هذا المتصفح كل ما أُضيف أثناء التجربة: الطلبات والاستمارات والرسائل والإشعارات والجهات المسجلة،
                وتعود البيانات التجريبية إلى حالتها الأولى. سيتم تسجيل خروجك. لا يمكن التراجع عن هذه الخطوة.
              </p>
              <div className="mt-5 flex justify-start gap-2">
                <button
                  type="button"
                  onClick={resetDemo}
                  className="rounded-lg bg-[#DC2626] px-4 py-2.5 text-[13px] font-semibold text-white hover:bg-[#B91C1C]"
                >
                  نعم، أعد الضبط
                </button>
                <button
                  type="button"
                  autoFocus
                  onClick={() => setConfirmReset(false)}
                  className="rounded-lg border border-[#E2E8F0] px-4 py-2.5 text-[13px] font-semibold text-[#172033] hover:bg-[#F8FAFC]"
                >
                  إلغاء
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </header>
  );
}
