import { useEffect, useState } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { clearActiveStudentId } from "../../services/studentTrainingEligibility";
import { logout as endSession } from "../../api/auth";
import { fetchNotifications } from "../../api/student";
import {
  LayoutDashboard,
  Home,
  BriefcaseBusiness,
  Inbox,
  Users,
  CalendarCheck,
  Star,
  UserRoundCog,
  ChartNoAxesColumn,
  Bell,
  Building2,
  Settings,
  LogOut,
  X,
  ClipboardList,
  FileText,
  CalendarDays,
  CircleCheck,
  GraduationCap,
  FileCheck,
  BadgeCheck,
  Activity,
  UserRound,
  Mail,
  ClipboardCheck,
  Award,
  User,
  House,
} from "lucide-react";

const menus = {
  student: [
    ["الرئيسية", "/student/dashboard", House],
    ["فرص التدريب", "/student/opportunities", BriefcaseBusiness],
    ["طلباتي", "/student/applications", FileCheck],
    ["تدريبي", "/student/training-profile", ClipboardCheck],
    ["الشهادة", "/student/certificate", GraduationCap],
    ["الرسائل", "/student/notifications", Mail],
    ["الملف الشخصي", "/student/profile", User],
  ],
  admin: [
    ["لوحة التحكم", "/admin/dashboard", LayoutDashboard], ["الطلاب", "/admin/students", Users], ["طلبات التدريب", "/admin/training-requests", FileCheck], ["جهات التدريب", "/admin/training-organizations", Building2], ["اعتماد التدريب", "/admin/approvals", BadgeCheck], ["متابعة التدريب", "/admin/training-monitoring", Activity], ["السجلات اليومية", "/admin/daily-logs", ClipboardList], ["التقارير", "/admin/reports", FileText], ["التقييمات", "/admin/evaluations", Star], ["الإشعارات", "/admin/announcements", Bell], ["الملف الشخصي", "/admin/profile", UserRound], ["الإعدادات", "/admin/settings", Settings],
  ],
  provider: [
    ["لوحة التحكم", "/training-provider/dashboard", LayoutDashboard], ["فرص التدريب", "/training-provider/opportunities", BriefcaseBusiness], ["طلبات الطلاب", "/training-provider/requests", Inbox], ["المتدربون", "/training-provider/trainees", Users], ["الحضور والسجلات", "/training-provider/attendance", CalendarCheck], ["التقييمات", "/training-provider/evaluations", Star], ["المشرفون الميدانيون", "/training-provider/supervisors", UserRoundCog], ["الإحصائيات", "/training-provider/statistics", ChartNoAxesColumn], ["الإشعارات", "/training-provider/notifications", Bell], ["ملف الجهة", "/training-provider/profile", Building2], ["الإعدادات", "/training-provider/settings", Settings],
  ],
};

const providerImplemented = new Set([
  "/training-provider/dashboard",
  "/training-provider/opportunities",
  "/training-provider/requests",
  "/training-provider/trainees",
  "/training-provider/settings",
  "/training-provider/notifications",
  "/training-provider/evaluations",
  "/training-provider/profile",
  "/training-provider/supervisors",
  "/training-provider/attendance",
  "/training-provider/statistics",
]);

export default function PortalSidebar({
  role = "student",
  open,
  onClose,
  onLogout,
  onUnavailable,
}) {
  const location = useLocation();
  const navigate = useNavigate();
  const [internalOpen, setInternalOpen] = useState(false);
  const [unreadMessages, setUnreadMessages] = useState(0);
  const controlled = typeof open === "boolean";
  const isOpen = controlled ? open : internalOpen;
  const items = menus[role] || menus.student;

  useEffect(() => {
    if (role !== "student") return undefined;
    let active = true;
    const refreshUnread = async () => {
      try {
        const notifications = await fetchNotifications();
        if (active) setUnreadMessages(notifications.filter(item => item.unread).length);
      } catch {
        if (active) setUnreadMessages(0);
      }
    };
    refreshUnread();
    window.addEventListener("tadreeb-notifications-changed", refreshUnread);
    window.addEventListener("tadreeb-demo-data-changed", refreshUnread);
    return () => {
      active = false;
      window.removeEventListener("tadreeb-notifications-changed", refreshUnread);
      window.removeEventListener("tadreeb-demo-data-changed", refreshUnread);
    };
  }, [role]);

  const close = () => {
    setInternalOpen(false);
    onClose?.();
  };

  useEffect(() => {
    if (controlled) return;
    const eventName = `toggle-${role === "provider" ? "training-provider" : role}-sidebar`;
    const toggle = () => setInternalOpen((value) => !value);
    window.addEventListener(eventName, toggle);
    return () => window.removeEventListener(eventName, toggle);
  }, [controlled, role]);

  useEffect(() => {
    close();
  }, [location.pathname]);

  useEffect(() => {
    if (!isOpen) return;
    const oldOverflow = document.body.style.overflow;
    const handleEscape = (event) => {
      if (event.key === "Escape") close();
    };
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.body.style.overflow = oldOverflow;
      document.removeEventListener("keydown", handleEscape);
    };
  }, [isOpen]);

  const handleLogout = () => {
    close();
    if (role === "student") clearActiveStudentId();
    endSession();
    if (onLogout) onLogout();
    else {
      navigate(
        role === "provider"
          ? "/training-provider/login"
          : role === "admin"
            ? "/admin/login"
            : "/"
      );
    }
  };

  const title =
    role === "provider"
      ? "بوابة جهات التدريب الميداني"
      : role === "admin"
        ? "بوابة الإدارة والإشراف الأكاديمي"
        : "برمجيات وقواعد بيانات";

  const isStudent = role === "student";

  return (
    <>
      <button
        type="button"
        aria-label="إغلاق القائمة"
        onClick={close}
        className={`fixed inset-0 z-40 bg-[#0F172A]/45 backdrop-blur-[1px] transition-opacity duration-300 lg:hidden ${
          isOpen
            ? "pointer-events-auto opacity-100"
            : "pointer-events-none opacity-0"
        }`}
      />

      <aside
        dir="rtl"
        aria-label={`قائمة ${role}`}
        className={`fixed right-0 top-0 z-50 flex h-dvh w-[280px] shrink-0 flex-col overflow-hidden bg-[#103B9B] font-['Cairo'] text-white transition-transform duration-300 ease-out ${
          isOpen ? "translate-x-0" : "translate-x-full"
        } lg:order-first lg:sticky lg:top-0 lg:z-auto lg:translate-x-0 lg:transition-none`}
      >
        {/* Brand header */}
        <div
          className={`relative flex shrink-0 items-center px-5 ${
            isStudent ? "h-[80px] pt-1" : "h-[96px]"
          }`}
        >
          <img
            src="/logo.svg"
            alt="شعار بوابة التدريب الميداني"
            className={isStudent ? "h-[52px] w-[52px] shrink-0 object-contain" : "h-[48px] w-[48px] shrink-0 object-contain"}
          />

          <div className="mr-[10px] min-w-0 text-right">
            <h2 className={`${isStudent ? "text-[15px]" : "text-[15px]"} m-0 whitespace-nowrap font-bold leading-[20px] tracking-[.3px]`}>
              بوابة التدريب الميداني
            </h2>
            <p className="m-0 mt-[2px] whitespace-nowrap text-[11px] font-medium leading-[16px] text-white/90">
              كلية الدراسات المتوسطة - الأزهر
            </p>
          </div>

          <button
            type="button"
            aria-label="إغلاق القائمة"
            onClick={close}
            className="absolute left-[14px] top-[14px] hidden h-[32px] w-[32px] items-center justify-center rounded-[8px] border border-white/15 bg-white/10 text-white transition hover:bg-white/20 max-lg:flex"
          >
            <X size={18} />
          </button>
        </div>

        {/* Navigation */}
        <div className="sidebar-scroll min-h-0 flex-1 overflow-x-hidden overflow-y-auto">
          <nav
            aria-label="القائمة الرئيسية"
            className={`px-[9px] pb-4 ${isStudent ? "pt-[16px]" : "pt-[20px]"}`}
          >
            <div className="flex flex-col gap-[4px]">
              {items.map(([label, path, Icon]) => {
                const active =
                  location.pathname === path ||
                  location.pathname.startsWith(`${path}/`) ||
                  (role === "admin" &&
                    path === "/admin/training-organizations" &&
                    location.pathname.startsWith(
                      "/admin/approvals/training-providers"
                    ));

                const disabled =
                  role === "provider" && !providerImplemented.has(path);

                return (
                  <NavLink
                    key={path}
                    to={path}
                    onClick={(event) => {
                      if (disabled) {
                        event.preventDefault();
                        onUnavailable?.(label);
                        return;
                      }
                      close();
                    }}
                    aria-current={active ? "page" : undefined}
                    className={`relative flex h-[44px] w-full items-center gap-[12px] rounded-[10px] px-[16px] text-[14px] leading-[20px] transition-all duration-200 ${
                      active
                        ? "bg-white font-bold text-[#103B9B] shadow-[0_1px_2px_rgba(0,0,0,0.05)]"
                        : "bg-transparent font-medium text-white/90 hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    <Icon size={20} strokeWidth={1.8} className="shrink-0" />
                    <span className="whitespace-nowrap">{label}</span>

                    {isStudent && label === "الرسائل" && unreadMessages > 0 && (
                      <span className="mr-auto flex h-[22px] min-w-[22px] items-center justify-center rounded-full bg-[#FF713D] px-1 text-[11px] font-bold leading-none text-white">
                        {unreadMessages > 99 ? "99+" : unreadMessages}
                      </span>
                    )}
                  </NavLink>
                );
              })}
            </div>
          </nav>
        </div>

        {/* Bottom actions and academic year */}
        <div className="shrink-0 bg-[#103B9B] pt-[8px]">
          <div className="px-[25px] pb-[12px]">
            <button
              type="button"
              onClick={handleLogout}
              className="flex h-[44px] w-full items-center gap-[12px] rounded-[10px] px-[8px] text-[14px] font-medium leading-[20px] text-white/90 transition hover:bg-white/10 hover:text-white"
            >
              <LogOut size={21} strokeWidth={1.8} className="shrink-0" />
              <span>تسجيل الخروج</span>
            </button>
          </div>

          <div className="px-[12px] pb-[16px]">
            <div className="flex min-h-[68px] w-full flex-col items-center justify-center rounded-[10px] border border-white/10 bg-white/[0.05] px-[10px] py-[10px] text-center">
              {isStudent ? (
                <>
                  <p className="m-0 whitespace-nowrap text-[11px] leading-[16px] text-white/75">
                    الفصل الدراسي الثاني 2026 / 2027
                  </p>
                  <p className="m-0 mt-[2px] whitespace-nowrap text-[11px] font-bold leading-[16px] text-[#28C5DF]">
                    برمجيات وقواعد بيانات
                  </p>
                </>
              ) : (
                <>
                  <p className="m-0 whitespace-nowrap text-[11px] leading-[16px] text-white/70">
                    كلية الدراسات المتوسطة - بوابة التدريب
                  </p>
                  <p className="m-0 mt-[2px] whitespace-nowrap text-[11px] font-bold leading-[16px] text-[#28C5DF]">
                    {title}
                  </p>
                </>
              )}
            </div>
          </div>
        </div>
      </aside>

      <style>{`
        .sidebar-scroll {
          scrollbar-width: thin;
          scrollbar-color: rgba(255,255,255,.24) transparent;
        }
        .sidebar-scroll::-webkit-scrollbar { width: 5px; }
        .sidebar-scroll::-webkit-scrollbar-thumb {
          background: rgba(255,255,255,.24);
          border-radius: 8px;
        }
      `}</style>
    </>
  );
}
