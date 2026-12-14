import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Bell, Menu, Building2, LogOut, Mail } from "lucide-react";
import { CHAT_EVENT as MESSAGES_EVENT, unreadChatCount as getUnreadMessageCount } from "../../services/chatStore";
import { logout as endSession } from "../../api/auth";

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
}) {
  const navigate = useNavigate();
  const [panel, setPanel] = useState("");
  const [unreadMessages, setUnreadMessages] = useState(() => getUnreadMessageCount());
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

  const menuItems =
    role === "provider"
      ? [
          ["ملف الجهة", Building2],
          ["تسجيل الخروج", LogOut],
        ]
      : [["تسجيل الخروج", LogOut]];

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
            <span className="flex h-[40px] w-[40px] shrink-0 items-center justify-center rounded-[6px] bg-[#09379A]/10 text-[#09379A]">
              <Building2 size={22} strokeWidth={1.8} aria-hidden="true" />
            </span>
          ) : (
            <span className="flex h-[40px] w-[40px] shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#09379A]/20 bg-[#09379A]/10 font-['Cairo'] text-[14px] font-semibold text-[#09379A]">
              {avatar ? <img src={avatar} alt="" className="h-full w-full object-cover" /> : initials}
            </span>
          )}
          <span dir="rtl" className="ml-[16px] mr-0 min-w-0 shrink-0 text-right font-['Cairo']">
            <span className="block whitespace-nowrap text-[14px] font-semibold leading-[18px] text-[#1E293B]">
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
          aria-label="الإشعارات"
          onClick={() => {
            setPanel("");
            const prefix = role === "provider" ? "/training-provider" : role === "admin" ? "/admin" : "/student";
            navigate(role === "admin" ? "/admin/notifications" : `${prefix}/notifications`);
          }}
          className="relative flex h-[40px] w-[40px] shrink-0 items-center justify-center rounded-[8px] text-[#475569] transition hover:bg-[#F8FAFC] hover:text-[#09379A]"
        >
          <Bell size={20} strokeWidth={1.8} />
        </button>
        {role === "student" && (
          <button
            type="button"
            aria-label={`الرسائل${unreadMessages ? `، ${unreadMessages} غير مقروءة` : ""}`}
            onClick={() => {
              setPanel("");
              navigate("/student/messages");
            }}
            className="relative ml-[8px] flex h-[40px] w-[40px] shrink-0 items-center justify-center rounded-[8px] text-[#475569] transition hover:bg-[#F8FAFC] hover:text-[#09379A]"
          >
            <Mail size={20} strokeWidth={1.8} />
            {unreadMessages > 0 && (
              <span className="absolute -right-[2px] -top-[1px] flex h-[17px] min-w-[17px] items-center justify-center rounded-full bg-[#FF713D] px-1 text-[10px] font-bold leading-none text-white">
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
            className="relative ml-[8px] flex h-[40px] w-[40px] shrink-0 items-center justify-center rounded-[8px] text-[#475569] transition hover:bg-[#F8FAFC] hover:text-[#09379A]"
          >
            <Mail size={20} strokeWidth={1.8} />
            {unreadMessages > 0 && (
              <span className="absolute -right-[2px] -top-[1px] flex h-[17px] min-w-[17px] items-center justify-center rounded-full bg-[#FF713D] px-1 text-[10px] font-bold leading-none text-white">
                {unreadMessages > 99 ? "99+" : unreadMessages}
              </span>
            )}
          </button>
        )}
        {panel === "user" && (
          <div
            dir="rtl"
            className="absolute left-0 top-[52px] z-50 w-[226px] rounded-[11px] border border-[#E0E7F2] bg-white p-2 text-right shadow-xl"
          >
            {menuItems.map(([label, Icon]) => (
              <button
                key={label}
                type="button"
                onClick={() => {
                  setPanel("");
                  if (label === "تسجيل الخروج") logout();
                  else goTo(label);
                }}
                className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-[13px] text-[#1E293B] hover:bg-[#F8FAFC]"
              >
                <Icon size={17} />
                {label}
              </button>
            ))}
          </div>
        )}
      </div>
      <button
        type="button"
        aria-label="فتح القائمة"
        onClick={() => (onMenu ? onMenu() : window.dispatchEvent(new Event(toggleEvent)))}
        className="ml-auto hidden h-[42px] w-[42px] shrink-0 cursor-pointer items-center justify-center rounded-[9px] border border-[#E2E8F0] bg-white text-[#09379A] transition hover:border-[#C8D5E7] hover:bg-[#F8FAFC] active:scale-[0.97] max-lg:flex"
      >
        <Menu size={22} strokeWidth={1.8} />
      </button>
    </header>
  );
}
