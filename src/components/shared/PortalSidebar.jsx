import { myOffers } from "../../services/providerOffers";
import { courseKind, myCourses } from "../../services/studentCourses";
import {
  getExternalTrainingRequests,
  EXTERNAL_TRAINING_REQUESTS_EVENT,
} from "../../services/externalTrainingRequestsStore";
import { pendingFormsCount } from "../../services/externalFormsQueue";
import { STUDENT_REGISTRATIONS_EVENT, pendingStudentRegistrationsCount } from "../../services/studentRegistrations";
import { SUGGESTED_ORGANIZATIONS_EVENT, pendingSuggestionsCount } from "../../services/suggestedOrganizations";
import { FORMS_EVENT } from "../../services/trainingEvaluation";
import { useEffect, useState } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { clearActiveStudentId } from "../../services/studentTrainingEligibility";
import { logout as endSession } from "../../api/auth";

import { CHAT_EVENT as MESSAGES_EVENT, unreadChatCount as getUnreadMessageCount } from "../../services/chatStore";

import { getCurrentUser } from "../../api/auth";
import { getUniversityStudentRecord } from "../../services/universityStudentService";
import {
  LayoutDashboard,
  BriefcaseBusiness,
  Users,
  Star,
  Lightbulb,
  UserRound,
  UserRoundCog,
  Building2,
  LogOut,
  X,
  ClipboardList,
  CalendarDays,
  GraduationCap,
  FileCheck,
  Mail,
  ClipboardCheck,
  House,
  Settings,
  Wrench,
} from "lucide-react";

const menus = {
  student: [
    ["الرئيسية", "/student/dashboard", House],
    ["فرص التدريب", "/student/opportunities", BriefcaseBusiness],
    ["الورشات", "/student/workshops", Wrench],
    ["طلبي", "/student/applications", FileCheck],
    ["تدريبي", "/student/training-profile", ClipboardCheck],
    ["الشهادة", "/student/certificate", GraduationCap],
    ["الرسائل", "/student/messages", Mail],
    ["الملف الشخصي", "/student/profile", UserRound],
  ],
  admin: [
    ["لوحة التحكم", "/admin/dashboard", LayoutDashboard],
    ["جهات التدريب", "/admin/training-organizations", Building2],
    ["الجهات المقترحة", "/admin/suggested-organizations", Lightbulb],
    ["الطلاب", "/admin/students", Users],
    ["طلبات اعتماد الفرص", "/admin/external-training-requests", ClipboardList],
    ["الاستمارات", "/admin/incoming-forms", Star],
    ["الورشات", "/admin/announcements", CalendarDays],
    ["الرسائل", "/admin/messages", Mail],
  ],
  provider: [
    ["لوحة التحكم", "/training-provider/dashboard", LayoutDashboard],
    ["فرص التدريب", "/training-provider/opportunities", BriefcaseBusiness],
    ["الورشات", "/training-provider/workshops", Wrench],
    ["الطلاب", "/training-provider/requests", Users],
    ["المشرفون", "/training-provider/supervisors", UserRoundCog],
    ["الرسائل", "/training-provider/messages", Mail],
    ["الإعدادات", "/training-provider/settings", Settings],
    ["ملف الجهة", "/training-provider/profile", Building2],
  ],
};

const providerImplemented = new Set([
  "/training-provider/messages",
  "/training-provider/settings",
  "/training-provider/dashboard",
  "/training-provider/opportunities",
  "/training-provider/workshops",
  "/training-provider/requests",
  "/training-provider/notifications",
  "/training-provider/profile",
  "/training-provider/supervisors",
]);

export default function PortalSidebar({ role = "student", open, onClose, onLogout, onUnavailable }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [internalOpen, setInternalOpen] = useState(false);
  const controlled = typeof open === "boolean";
  const isOpen = controlled ? open : internalOpen;
  // A student sees "فرص التدريب", "الورشات" or both, depending on the registered courses.
  // A provider sees them depending on what the organization offers.
  const kinds =
    role === "student" ? new Set(myCourses().map(courseKind)) : role === "provider" ? new Set(myOffers()) : null;
  const items = (menus[role] || menus.student).filter(
    ([, path]) =>
      !kinds ||
      (path.endsWith("/workshops")
        ? kinds.has("workshop")
        : !path.endsWith("/opportunities") || kinds.has("training") || !kinds.size),
  );
  const [unreadMessages, setUnreadMessages] = useState(() => getUnreadMessageCount());
  const [newRequests, setNewRequests] = useState(0);
  const [pendingForms, setPendingForms] = useState(0);
  const [newRegistrations, setNewRegistrations] = useState(0);
  const [newSuggestions, setNewSuggestions] = useState(0);
  useEffect(() => {
    if (role !== "admin") return undefined;
    const refresh = () => setNewSuggestions(pendingSuggestionsCount());
    refresh();
    const events = [SUGGESTED_ORGANIZATIONS_EVENT, EXTERNAL_TRAINING_REQUESTS_EVENT, "storage"];
    events.forEach((name) => window.addEventListener(name, refresh));
    return () => events.forEach((name) => window.removeEventListener(name, refresh));
  }, [role]);
  useEffect(() => {
    if (role !== "admin") return undefined;
    const refresh = () => setNewRegistrations(pendingStudentRegistrationsCount());
    refresh();
    window.addEventListener(STUDENT_REGISTRATIONS_EVENT, refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener(STUDENT_REGISTRATIONS_EVENT, refresh);
      window.removeEventListener("storage", refresh);
    };
  }, [role]);
  useEffect(() => {
    if (role !== "admin") return undefined;
    const refresh = () => setPendingForms(pendingFormsCount());
    refresh();
    const events = [EXTERNAL_TRAINING_REQUESTS_EVENT, FORMS_EVENT, "storage", "tadreeb-demo-data-changed"];
    events.forEach((name) => window.addEventListener(name, refresh));
    return () => events.forEach((name) => window.removeEventListener(name, refresh));
  }, [role]);
  useEffect(() => {
    if (role !== "admin") return;
    const refresh = () => setNewRequests(getExternalTrainingRequests().filter((r) => r.status === "pending").length);
    refresh();
    window.addEventListener(EXTERNAL_TRAINING_REQUESTS_EVENT, refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener(EXTERNAL_TRAINING_REQUESTS_EVENT, refresh);
      window.removeEventListener("storage", refresh);
    };
  }, [role]);
  const [registeredCourse, setRegisteredCourse] = useState("");
  const [studentSpecialization, setStudentSpecialization] = useState("");

  useEffect(() => {
    if (role !== "student") {
      setRegisteredCourse("");
      setStudentSpecialization("");
      return;
    }

    let cancelled = false;
    const loadRegisteredCourse = async () => {
      const user = getCurrentUser();
      const studentId = user?.university_id || user?.username || user?.student_id || user?.studentId;
      if (!studentId) {
        if (!cancelled) {
          setRegisteredCourse("");
          setStudentSpecialization("");
        }
        return;
      }
      try {
        const record = await getUniversityStudentRecord(studentId);
        if (!cancelled) {
          setRegisteredCourse(record?.isTrainingCourseRegistered ? record.registeredCourse || "" : "");
          setStudentSpecialization(record?.specialization || "");
        }
      } catch {
        if (!cancelled) {
          setRegisteredCourse("");
          setStudentSpecialization("");
        }
      }
    };

    loadRegisteredCourse();
    window.addEventListener("storage", loadRegisteredCourse);
    window.addEventListener("tadreeb-university-student-updated", loadRegisteredCourse);
    return () => {
      cancelled = true;
      window.removeEventListener("storage", loadRegisteredCourse);
      window.removeEventListener("tadreeb-university-student-updated", loadRegisteredCourse);
    };
  }, [role]);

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
        role === "provider" ? "/training-provider/login" : role === "admin" ? "/admin/login" : "/student/login",
        { replace: true },
      );
    }
  };

  const title =
    role === "provider"
      ? "بوابة جهة التدريب"
      : role === "admin"
        ? "بوابة الإدارة والإشراف الأكاديمي"
        : "برمجيات وقواعد بيانات";

  // The three portals share one sidebar with the same spacing (the administration's measurements).
  const isStudent = role === "student";

  return (
    <>
      <button
        type="button"
        aria-label="إغلاق القائمة"
        onClick={close}
        className={`fixed inset-0 z-40 bg-[#0F172A]/45 backdrop-blur-[1px] transition-opacity duration-300 lg:hidden ${
          isOpen ? "pointer-events-auto opacity-100" : "pointer-events-none opacity-0"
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
        <div className="relative flex h-[96px] shrink-0 items-center px-5">
          <img
            src="/logo.svg"
            alt="شعار بوابة التدريب الميداني"
            className={"h-[48px] w-[48px] shrink-0 object-contain"}
          />

          <div className="mr-[10px] min-w-0 text-right">
            <h2 className="m-0 whitespace-nowrap text-[16px] font-bold leading-[20px] tracking-[.3px]">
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
            className="absolute left-[9px] top-[9px] hidden h-[32px] w-[32px] items-center justify-center rounded-lg border border-white/15 bg-white/10 text-white transition hover:bg-white/20 max-lg:flex"
          >
            <X size={18} />
          </button>
        </div>

        {/* Navigation */}
        <div className="sidebar-scroll min-h-0 flex-1 overflow-x-hidden overflow-y-auto">
          <nav aria-label="القائمة الرئيسية" className="px-[9px] pb-4 pt-[20px]">
            <div className="flex flex-col gap-[4px]">
              {items.map(([label, path, Icon]) => {
                const active = location.pathname === path || location.pathname.startsWith(`${path}/`);

                const disabled = role === "provider" && !providerImplemented.has(path);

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
                    className={`relative flex h-[44px] w-full items-center gap-[12px] rounded-lg px-[16px] text-[14px] leading-[20px] transition-all duration-200 ${
                      active
                        ? "bg-white font-bold text-[#103B9B] shadow-[0_1px_2px_rgba(0,0,0,0.05)]"
                        : "bg-transparent font-medium text-white/90 hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    <Icon size={20} strokeWidth={1.8} className="shrink-0" />
                    <span className="whitespace-nowrap">{label}</span>

                    {role === "admin" && path === "/admin/external-training-requests" && newRequests > 0 && (
                      <span className="mr-auto rounded-full bg-[#FF713D] px-2 py-1 text-[11px] font-bold text-white">
                        {newRequests}
                      </span>
                    )}
                    {role === "admin" && path === "/admin/suggested-organizations" && newSuggestions > 0 && (
                      <span
                        title="جهات من الطلاب بانتظار قرارك"
                        className="mr-auto rounded-full bg-[#FF713D] px-2 py-1 text-[11px] font-bold text-white"
                      >
                        {newSuggestions}
                      </span>
                    )}
                    {role === "admin" && path === "/admin/students" && newRegistrations > 0 && (
                      <span
                        title="طلبات تسجيل بانتظار القبول"
                        className="mr-auto rounded-full bg-[#FF713D] px-2 py-1 text-[11px] font-bold text-white"
                      >
                        {newRegistrations}
                      </span>
                    )}
                    {role === "admin" && path === "/admin/incoming-forms" && pendingForms > 0 && (
                      <span
                        title="استمارات بانتظار التقييم"
                        className="mr-auto rounded-full bg-[#FF713D] px-2 py-1 text-[11px] font-bold text-white"
                      >
                        {pendingForms}
                      </span>
                    )}
                    {label === "الرسائل" && unreadMessages > 0 && (
                      <span
                        aria-label={`${unreadMessages} رسائل غير مقروءة`}
                        className="mr-auto flex h-[22px] min-w-[22px] items-center justify-center rounded-full bg-[#FF713D] px-1 text-[11px] font-bold leading-none text-white"
                      >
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
              className="flex h-[44px] w-full items-center gap-[12px] rounded-lg px-[8px] text-[14px] font-medium leading-[20px] text-white/90 transition hover:bg-white/10 hover:text-white"
            >
              <LogOut size={21} strokeWidth={1.8} className="shrink-0" />
              <span>تسجيل الخروج</span>
            </button>
          </div>

          <div className="px-[12px] pb-[16px]">
            <div className="flex min-h-[68px] w-full flex-col items-center justify-center rounded-lg border border-white/10 bg-white/[0.05] px-[10px] py-[10px] text-center">
              {isStudent ? (
                <>
                  <p className="m-0 whitespace-nowrap text-[11px] leading-[16px] text-white/75">
                    الفصل الدراسي الثاني 2026 / 2027
                  </p>
                  {studentSpecialization && (
                    <p className="m-0 mt-[2px] max-w-full whitespace-normal break-words text-[11px] leading-[15px] text-white/75">
                      {studentSpecialization}
                    </p>
                  )}
                  {registeredCourse && (
                    <p className="m-0 mt-[2px] max-w-full whitespace-normal break-words text-[11px] font-bold leading-[16px] text-[#28C5DF]">
                      {registeredCourse}
                    </p>
                  )}
                </>
              ) : (
                <>
                  <p className="m-0 whitespace-nowrap text-[11px] leading-[16px] text-white/70">
                    {role === "provider" ? "الفصل الدراسي الأول 2026 / 2027" : "كلية الدراسات المتوسطة - بوابة التدريب"}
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
