
import { useEffect, useRef, useState } from "react";

import {
  Bell,
  Menu,
  CheckCheck,
  Inbox,
  FileText,
  CalendarCheck,
  Star,
  Building2,
  Settings,
  LogOut,
} from "lucide-react";

// =====================================================
// INITIAL NOTIFICATIONS
// =====================================================

const initialNotifications = [
  {
    id: 1,
    title: "طلب تدريب جديد",
    time: "منذ 15 دقيقة",
    Icon: Inbox,
    iconBg: "bg-[#FFE4D8]",
    iconColor: "text-[#B93813]",
    read: false,
  },
  {
    id: 2,
    title: "سجل يومي جديد",
    time: "منذ ساعة",
    Icon: FileText,
    iconBg: "bg-[#E7EDF8]",
    iconColor: "text-[#09379A]",
    read: false,
  },
  {
    id: 3,
    title: "غياب متدربين",
    time: "اليوم 09:30",
    Icon: CalendarCheck,
    iconBg: "bg-[#E7EDF8]",
    iconColor: "text-[#09379A]",
    read: false,
  },
  {
    id: 4,
    title: "تقييم مطلوب",
    time: "أمس",
    Icon: Star,
    iconBg: "bg-[#FFE4D8]",
    iconColor: "text-[#B93813]",
    read: false,
  },
];

// =====================================================
// TRAINING PROVIDER HEADER
// SAME ADMIN HEADER DESIGN
// =====================================================

export default function Header({
  onMenu,
  onLogout,
  onUnavailable,
}) {
  const [panel, setPanel] = useState("");

  const [notifications, setNotifications] = useState(
    initialNotifications
  );

  const wrap = useRef(null);

  // =====================================================
  // CLOSE DROPDOWNS
  // =====================================================

  useEffect(() => {
    const close = (event) => {
      if (
        wrap.current &&
        !wrap.current.contains(event.target)
      ) {
        setPanel("");
      }
    };

    const escape = (event) => {
      if (event.key === "Escape") {
        setPanel("");
      }
    };

    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", escape);

    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", escape);
    };
  }, []);

  // =====================================================
  // UNREAD NOTIFICATIONS
  // =====================================================

  const unread = notifications.filter(
    (notification) => !notification.read
  ).length;

  // =====================================================
  // OPEN SIDEBAR
  // =====================================================

  const openSidebar = () => {
    if (onMenu) {
      onMenu();
    } else {
      window.dispatchEvent(
        new Event("toggle-training-provider-sidebar")
      );
    }
  };

  // =====================================================
  // MARK ALL NOTIFICATIONS AS READ
  // =====================================================

  const markAllRead = () => {
    setNotifications((previous) =>
      previous.map((notification) => ({
        ...notification,
        read: true,
      }))
    );
  };

  // =====================================================
  // JSX
  // =====================================================

  return (
    <header
      dir="ltr"
      className="
        relative
        z-30
        flex
        h-[72px]
        w-full
        shrink-0
        items-center
        bg-white
        px-4
        shadow-[0_1px_4px_rgba(0,0,0,0.16)]
        sm:px-6
        lg:px-[43px]
      "
    >
      {/* LEFT SIDE - TRAINING PROVIDER */}

      <div
        ref={wrap}
        className="relative flex min-w-0 items-center"
      >
        {/* PROFILE */}

        <button
          type="button"
          onClick={() =>
            setPanel((previous) =>
              previous === "user" ? "" : "user"
            )
          }
          aria-label="قائمة حساب جهة التدريب"
          aria-expanded={panel === "user"}
          className="
            flex
            min-w-0
            shrink-0
            cursor-pointer
            items-center
            text-left
          "
        >
          {/* AVATAR */}

          <div
            className="
              flex
              h-[40px]
              w-[40px]
              shrink-0
              items-center
              justify-center
              rounded-full
              border
              border-[#09379A]/20
              bg-[#09379A]/10
              font-['Cairo']
              text-[14px]
              font-semibold
              text-[#09379A]
            "
          >
            خع
          </div>

          {/* PROVIDER DATA */}

          <div
            dir="rtl"
            className="
              ml-[16px]
              mr-0
              min-w-0
              shrink-0
              text-right
              font-['Cairo']
            "
          >
            <p
              className="
                m-0
                whitespace-nowrap
                text-[14px]
                font-semibold
                leading-[18px]
                text-[#1E293B]
              "
            >
              م. خالد عودة
            </p>

            <p
              className="
                m-0
                mt-[2px]
                max-w-[235px]
                truncate
                text-[12px]
                font-normal
                leading-[14px]
                text-[#64748B]
              "
              title="مسؤول التدريب - شركة القدس للاتصالات"
            >
              مسؤول التدريب - شركة القدس للاتصالات
            </p>
          </div>
        </button>

        {/* SEPARATOR */}

        <div
          className="
            ml-[16px]
            mr-[15px]
            h-[32px]
            w-px
            shrink-0
            bg-[#E2E8F0]
          "
        />

        {/* NOTIFICATION BUTTON */}

        <button
          type="button"
          aria-label="الإشعارات"
          aria-expanded={panel === "bell"}
          onClick={() =>
            setPanel((previous) =>
              previous === "bell" ? "" : "bell"
            )
          }
          className="
            relative
            flex
            h-[40px]
            w-[40px]
            shrink-0
            items-center
            justify-center
            rounded-[8px]
            text-[#475569]
            transition
            hover:bg-[#F8FAFC]
            hover:text-[#09379A]
          "
        >
          <Bell size={20} strokeWidth={1.8} />

          {unread > 0 && (
            <span
              className="
                absolute
                left-[8px]
                top-[8px]
                h-[8px]
                w-[8px]
                rounded-full
                bg-[#FF6534]
                ring-2
                ring-white
              "
            />
          )}
        </button>

        {/* NOTIFICATIONS PANEL */}

        {panel === "bell" && (
          <div
            dir="rtl"
            className="
              absolute
              left-0
              top-[52px]
              z-50
              w-[min(370px,calc(100vw-32px))]
              rounded-[12px]
              border
              border-[#E0E7F2]
              bg-white
              p-3
              text-right
              shadow-xl
            "
          >
            {/* NOTIFICATIONS TITLE */}

            <p className="mb-3 text-[12px] font-bold text-[#1E293B]">
              آخر الإشعارات ({unread} غير مقروء)
            </p>

            {/* NOTIFICATIONS LIST */}

            <div className="space-y-1">
              {notifications.map(
                ({
                  id,
                  title,
                  time,
                  Icon,
                  iconBg,
                  iconColor,
                  read,
                }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      setNotifications((previous) =>
                        previous.map((notification) =>
                          notification.id === id
                            ? {
                                ...notification,
                                read: true,
                              }
                            : notification
                        )
                      );

                      setPanel("");
                      onUnavailable?.("تفاصيل الإشعار");
                    }}
                    className="
                      flex
                      w-full
                      items-center
                      gap-3
                      rounded-lg
                      px-2
                      py-2
                      text-right
                      hover:bg-[#F8FAFC]
                    "
                  >
                    {/* COLORED NOTIFICATION ICON */}

                    <span
                      className={`
                        flex
                        h-9
                        w-9
                        shrink-0
                        items-center
                        justify-center
                        rounded-[8px]
                        ${iconBg}
                        ${iconColor}
                      `}
                    >
                      <Icon
                        size={19}
                        strokeWidth={2}
                        className={iconColor}
                      />
                    </span>

                    {/* NOTIFICATION CONTENT */}

                    <span className="flex-1">
                      <span className="block text-[12px] font-bold text-[#1E293B]">
                        {title}
                      </span>

                      <span className="text-[11px] text-[#64748B]">
                        {time}
                      </span>
                    </span>

                    {/* UNREAD DOT */}

                    {!read && (
                      <span
                        className="
                          h-2
                          w-2
                          shrink-0
                          rounded-full
                          bg-[#FF6534]
                        "
                      />
                    )}
                  </button>
                )
              )}
            </div>

            {/* NOTIFICATIONS ACTIONS */}

            <div className="mt-3 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={markAllRead}
                className="
                  rounded-lg
                  border
                  border-[#E0E7F2]
                  p-2
                  text-[11px]
                  hover:bg-[#F8FAFC]
                "
              >
                <CheckCheck
                  size={14}
                  className="ml-1 inline"
                />
                تحديد الكل كمقروء
              </button>

              <button
                type="button"
                onClick={() => {
                  setPanel("");
                  onUnavailable?.("الإشعارات");
                }}
                className="
                  rounded-lg
                  bg-[#09379A]
                  p-2
                  text-[11px]
                  text-white
                  hover:bg-[#072F86]
                "
              >
                عرض الكل
              </button>
            </div>
          </div>
        )}

        {/* USER MENU */}

        {panel === "user" && (
          <div
            dir="rtl"
            className="
              absolute
              left-0
              top-[52px]
              z-50
              w-[226px]
              rounded-[11px]
              border
              border-[#E0E7F2]
              bg-white
              p-2
              text-right
              shadow-xl
            "
          >
            {[
              ["ملف الجهة", Building2],
              ["الإعدادات", Settings],
              ["تسجيل الخروج", LogOut],
            ].map(([name, Icon]) => (
              <button
                key={name}
                type="button"
                onClick={() => {
                  setPanel("");

                  if (name === "تسجيل الخروج") {
                    onLogout?.();
                  } else {
                    onUnavailable?.(name);
                  }
                }}
                className="
                  flex
                  w-full
                  items-center
                  gap-3
                  rounded-lg
                  px-3
                  py-3
                  text-[13px]
                  text-[#1E293B]
                  hover:bg-[#F8FAFC]
                "
              >
                <Icon size={17} />

                {name}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* MOBILE MENU BUTTON */}

      <button
        type="button"
        aria-label="فتح القائمة"
        onClick={openSidebar}
        className="
          ml-auto
          hidden
          h-[42px]
          w-[42px]
          shrink-0
          cursor-pointer
          items-center
          justify-center
          rounded-[9px]
          border
          border-[#E2E8F0]
          bg-white
          text-[#09379A]
          transition
          hover:border-[#C8D5E7]
          hover:bg-[#F8FAFC]
          active:scale-[0.97]
          max-lg:flex
        "
      >
        <Menu size={22} strokeWidth={1.8} />
      </button>
    </header>
  );
}
