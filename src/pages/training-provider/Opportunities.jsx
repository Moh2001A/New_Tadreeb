import { useEffect, useState } from "react";
import { Navigate, useParams, useLocation, useNavigate } from "react-router-dom";
import { Plus, BriefcaseBusiness, Eye, Image as ImageIcon } from "lucide-react";
import {
  Page,
  Modal,
  SearchFilterBox,
  Badge,
  Info,
  btn,
  btnSm,
  primary,
  danger,
  control,
  panel,
} from "./ProviderPageUI";
import { readDemoDb, writeDemoDb } from "../../api/demoMode";
import { getActiveProviderOrganizationId, getActiveProviderOrganization } from "../../services/providerOrganization";
import { getCurrentUser } from "../../api/auth";

import { getSupervisorById, getSupervisorsForSpecialty, subscribeSupervisors } from "./supervisorsStore";
import TimeWheelPicker from "../../components/shared/TimeWheelPicker";
import ArabicDatePicker, { formatArabicDate } from "../../components/shared/ArabicDatePicker";
import FileDropZone from "../../components/shared/FileDropZone";
import ImageCropModal from "../../components/shared/ImageCropModal";
import { PROVIDER_SPECIALTIES, canonicalSpecialty } from "../../constants/providerSpecialties";
import { getProviderProfile } from "./providerProfileStore";
import { myOffers } from "../../services/providerOffers";
import { kindOf, textFor } from "../../constants/trainingKinds";
import { coursesForSpecialty } from "../../services/studentRegistrations";
import { courseKind, withCourse } from "../../services/studentCourses";
import { STORAGE_FULL_MESSAGE, isRecord, readJson, removeKey, writeJson } from "../../services/storage";

const NOTICE_KEY = "tadreeb-opp-notice";
const statuses = { published: "منشورة", draft: "مسودة", closed: "مغلقة" };
const OPPORTUNITY_SPECIALTIES = PROVIDER_SPECIALTIES;
// Opportunity images are cropped to a square so they fit the student cards and the details pages.
const IMAGE_ASPECT = 1,
  IMAGE_SIZE = 800;
const TRAINING_MODES = ["حضوري", "عن بعد"];
const TRAINING_PERIODS = ["صباحية", "مسائية"];
/** "13:30" → "1:30 م" for the details views. */
const timeLabel = (value) => {
  const [h, m] = String(value || "")
    .split(":")
    .map(Number);
  if (!Number.isFinite(h)) return "";
  return `${h % 12 || 12}:${String(m || 0).padStart(2, "0")} ${h < 12 ? "ص" : "م"}`;
};
const blank = {
  mode: "",
  period: "",
  start_time: "",
  end_time: "",
  title: "",
  specialization_name: "",
  supervisor_id: "",
  supervisor_name: "",
  location: "",
  seats: "",
  required_hours: "",
  start_date: "",
  end_date: "",
  application_deadline: "",
  description: "",
  image: "",
};
const fields = [
  ["title", "عنوان الفرصة"],
  ["seats", "عدد المقاعد المتاحة", "number"],
  ["specialization_name", "التخصص المستهدف"],
  ["supervisor_id", "المشرف الميداني"],
  ["location", "موقع التدريب"],
  ["mode", "نمط التدريب"],
  ["period", "فترة التدريب"],
  ["start_time", "بداية الدوام", "time"],
  ["end_time", "نهاية الدوام", "time"],
  ["start_date", "تاريخ البدء", "date"],
  ["end_date", "تاريخ الانتهاء", "date"],
  ["required_hours", "مدة التدريب بالساعات", "number"],
  ["application_deadline", "آخر موعد للتقديم", "date"],
];
const status = (o) => (o.status === "open" ? "published" : o.status);
const listText = (v) => (Array.isArray(v) ? v.join("، ") : v);
const displayValue = (o, k, t) =>
  k === "supervisor_id"
    ? o.supervisor_name || getSupervisorById(o.supervisor_id)?.name || ""
    : t === "date"
      ? formatArabicDate(o[k], { weekday: false })
      : t === "time"
        ? timeLabel(o[k])
        : o[k];
/** The provider's opportunities page; with kind "workshop" it is the workshops page (same steps). */
function DemoOpportunities({ kind }) {
  const tx = textFor(kind);
  const basePath = kind === "workshop" ? "/training-provider/workshops" : "/training-provider/opportunities";
  const id = getActiveProviderOrganizationId(),
    org = getActiveProviderOrganization(),
    navigate = useNavigate(),
    route = useLocation(),
    params = useParams();
  const [items, setItems] = useState([]),
    [q, Q] = useState(""),
    [tab, T] = useState("all"),
    [modal, M] = useState(""),
    [form, F] = useState(blank),
    [error, E] = useState(""),
    [notice, setNotice] = useState(() => {
      const saved = readJson(NOTICE_KEY, null, { session: true, accept: isRecord });
      return saved && Date.now() - saved.at < 4000 ? saved.text : "";
    }),
    [cropSrc, setCropSrc] = useState(""),
    [dateImpact, setDateImpact] = useState(null),
    [, setSupervisorsVersion] = useState(0);
  useEffect(() => subscribeSupervisors(() => setSupervisorsVersion((v) => v + 1)), []);
  const supervisorChoices = getSupervisorsForSpecialty(form.specialization_name);
  // Only the specialties this organization accepts (chosen in its profile). An opportunity saved
  // earlier under another specialty keeps it as an option so editing it does not silently change it.
  const profileSpecialties = (getProviderProfile().specialties || [])
    .map(canonicalSpecialty)
    .filter((x) => OPPORTUNITY_SPECIALTIES.includes(x))
    // Workshops are only for the specialties that have a workshop course.
    .filter((x) => kind !== "workshop" || coursesForSpecialty(x).some((course) => courseKind(course) === "workshop"));
  const specialtyChoices =
    form.specialization_name && !profileSpecialties.includes(form.specialization_name)
      ? [...profileSpecialties, form.specialization_name]
      : profileSpecialties;
  const pickImage = (file) => {
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      E("الصيغ المقبولة JPG وPNG وWebP.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      E("حجم الصورة يجب ألا يتجاوز 5 ميجابايت.");
      return;
    }
    E("");
    const reader = new FileReader();
    reader.onload = () => setCropSrc(String(reader.result || ""));
    reader.readAsDataURL(file);
  };
  const setField = (k, v) => {
    F((prev) => {
      const next = { ...prev, [k]: v };
      if (k === "specialization_name" && v !== prev.specialization_name) {
        next.supervisor_id = "";
        next.supervisor_name = "";
      }
      if (k === "supervisor_id") next.supervisor_name = getSupervisorById(v)?.name || "";
      return next;
    });
    setFieldErrors((prev) => ({ ...prev, [k]: "", ...(k === "specialization_name" ? { supervisor_id: "" } : {}) }));
  };
  // Closing a modal opened from /opportunities/:id navigates back to the list and remounts this page, so the message is carried over.
  const N = (text) => {
    setNotice(text);
    if (text) writeJson(NOTICE_KEY, { text, at: Date.now() }, { session: true });
  };
  useEffect(() => {
    const t = setTimeout(() => {
      removeKey(NOTICE_KEY, { session: true });
    }, 300);
    return () => clearTimeout(t);
  }, []);
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => N(""), 4500);
    return () => clearTimeout(timer);
  }, [notice]);
  const reload = () =>
    setItems(readDemoDb().opportunities.filter((o) => String(o.provider) === String(id) && kindOf(o) === kind));
  useEffect(() => {
    reload();
    window.addEventListener("tadreeb-demo-data-changed", reload);
    window.addEventListener("storage", reload);
    return () => {
      window.removeEventListener("tadreeb-demo-data-changed", reload);
      window.removeEventListener("storage", reload);
    };
  }, [id]);
  const open = (m, o = blank) => {
    F({
      ...blank,
      ...o,
      specialization_name: o.specialization_name ? canonicalSpecialty(o.specialization_name) : "",
      mode: o === blank ? "" : o.mode || "حضوري",
    });
    E("");
    setFieldErrors({});
    M(m);
  };
  useEffect(() => {
    if (route.pathname.endsWith("/add")) open("edit");
    else if (params.id) {
      const o = readDemoDb().opportunities.find((x) => String(x.id) === params.id && String(x.provider) === String(id));
      if (o) open(route.pathname.endsWith("/edit") ? "edit" : "detail", o);
    }
  }, [route.pathname, id]);
  const close = () => {
    M("");
    E("");
    if (route.pathname != basePath) navigate(basePath, { replace: true });
  };
  const requiredKeys = [
    "title",
    "specialization_name",
    "supervisor_id",
    "mode",
    "period",
    "start_time",
    "end_time",
    "seats",
    "start_date",
    "end_date",
    "required_hours",
  ];
  const [fieldErrors, setFieldErrors] = useState({});
  const valid = () => {
    const errors = {};
    const text = (k) => String(form[k] ?? "").trim();
    if (!text("title")) errors.title = tx("أدخل عنوان الفرصة.");
    if (!specialtyChoices.includes(form.specialization_name)) errors.specialization_name = "اختر التخصص.";
    else if (!supervisorChoices.some((x) => String(x.id) === String(form.supervisor_id)))
      errors.supervisor_id = supervisorChoices.length
        ? tx("اختر المشرف الميداني للفرصة.")
        : "لا يوجد مشرف نشط لهذا التخصص. أضف مشرفاً من صفحة المشرفين أولاً.";
    if (!TRAINING_MODES.includes(form.mode)) errors.mode = tx("اختر نمط التدريب.");
    if (form.mode === "حضوري" && !text("location")) errors.location = tx("أدخل موقع التدريب للتدريب الحضوري.");
    if (!TRAINING_PERIODS.includes(form.period)) errors.period = tx("اختر فترة التدريب.");
    if (!text("start_time")) errors.start_time = "حدد بداية الدوام.";
    if (!text("end_time")) errors.end_time = "حدد نهاية الدوام.";
    else if (text("start_time") && form.end_time <= form.start_time) errors.end_time = "يجب أن تكون بعد بداية الدوام.";
    if (!Number.isInteger(Number(form.seats)) || Number(form.seats) < 1) errors.seats = "أدخل عدداً صحيحاً موجباً.";
    if (!text("start_date")) errors.start_date = "حدد تاريخ البدء.";
    if (!text("end_date") || form.end_date < form.start_date) errors.end_date = "حدد تاريخ انتهاء لا يسبق البدء.";
    if (!Number.isFinite(Number(form.required_hours)) || Number(form.required_hours) <= 0)
      errors.required_hours = "أدخل عدد ساعات أكبر من صفر.";
    if (form.application_deadline && form.application_deadline > form.start_date)
      errors.application_deadline = "آخر موعد للتقديم يجب ألا يتجاوز تاريخ البدء.";
    setFieldErrors(errors);
    const first = Object.keys(errors)[0];
    if (first) {
      M("edit");
      requestAnimationFrame(() => {
        const el = document.getElementById("opp-" + first);
        el?.scrollIntoView({ block: "center", behavior: "smooth" });
        el?.focus({ preventScroll: true });
      });
      return false;
    }
    E("");
    return true;
  };
  // Accepted students who have not started yet follow the opportunity's dates.
  const linkedStudents = (db, oid) =>
    db.applications.filter(
      (a) =>
        String(a.placement?.opportunity ?? a.preferences?.[0]?.opportunity ?? a.opportunity) === String(oid) &&
        a.providerDecision === "accepted" &&
        !["in_training", "completed", "rejected", "withdrawn"].includes(a.status),
    );
  // Start the training for every accepted student of this opportunity at once.
  const startTraining = () => {
    const db = readDemoDb();
    const students = linkedStudents(db, form.id);
    if (!students.length) {
      E(tx("لا يوجد طلاب مقبولون بانتظار البدء في هذه الفرصة."));
      return;
    }
    const now = new Date();
    const today = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
    let nextId = Math.max(0, ...(db.notifications || []).map((x) => Number(x.id) || 0));
    students.forEach((a) => {
      a.status = "in_training";
      a.status_display = "قيد التدريب";
      a.training_started_at = now.toISOString();
      if (!a.placement?.start_date || String(a.placement.start_date) > today)
        a.placement = { ...(a.placement || {}), start_date: today };
      nextId += 1;
      db.notifications = [
        {
          id: nextId,
          student: a.student,
          title: kind === "workshop" ? "بدأت ورشتك" : "بدأ تدريبك الميداني",
          message: tx(
            `أعلنت ${form.provider_name || "جهة التدريب"} بدء التدريب في «${form.title}». يمكنك الآن متابعة تدريبك ورفع الاستمارة.`,
          ),
          kind: "training",
          target_path: withCourse("/student/training-profile", a.course),
          is_read: false,
          created_at: now.toISOString(),
        },
        ...(db.notifications || []),
      ];
    });
    const o = db.opportunities.find((x) => String(x.id) === String(form.id));
    if (o) {
      o.training_started_at = now.toISOString();
      if (!o.start_date || String(o.start_date) > today) o.start_date = today;
    }
    if (!writeDemoDb(db)) {
      E(STORAGE_FULL_MESSAGE);
      return;
    }
    close();
    N(`${tx("بدأ التدريب")} لـ ${students.length} ${students.length === 1 ? "طالب" : "طلاب"} في «${form.title}»`);
  };
  const save = (s, confirmDates = false) => {
    if (s === "published" && !valid()) return;
    if (s === "published" && org?.status !== "approved" && getCurrentUser()?.username !== "demo_provider") {
      E("يجب اعتماد جهة التدريب قبل النشر.");
      return;
    }
    const db = readDemoDb();
    const old = db.opportunities.find((x) => String(x.id) === String(form.id) && String(x.provider) === String(id));
    const n = {
      ...form,
      title: String(form.title || "").trim(),
      location: String(form.location || "").trim(),
      application_deadline: form.application_deadline || form.start_date || "",
      id:
        old?.id ??
        Math.max(
          0,
          ...db.opportunities.map((x) => Number(x.id) || 0),
          ...(db.deletedOpportunityIds || []).map((x) => Number(x) || 0),
        ) + 1,
      provider: id,
      provider_name: org?.name || getCurrentUser()?.full_name || "جهة التدريب",
      specialty: form.specialization_name,
      supervisor_id: form.supervisor_id || "",
      supervisor_name: getSupervisorById(form.supervisor_id)?.name || form.supervisor_name || "",
      supervisor: getSupervisorById(form.supervisor_id)?.name || form.supervisor_name || "",
      organizationName: org?.name || getCurrentUser()?.full_name,
      seats: Number(form.seats) || 0,
      free_seats: Math.max(
        0,
        Number(form.seats || 0) -
          (old ? Math.max(0, Number(old.seats || 0) - Number(old.free_seats ?? old.seats ?? 0)) : 0),
      ),
      required_hours: Number(form.required_hours) || 0,
      status: s,
      status_display: statuses[s],
      closure_reason: "",
      mode: form.mode || "حضوري",
      kind,
    };
    n.freeSeats = n.free_seats;
    const datesChanged =
      Boolean(old) &&
      (String(old.start_date || "") !== String(n.start_date || "") ||
        String(old.end_date || "") !== String(n.end_date || ""));
    const affected = datesChanged ? linkedStudents(db, n.id) : [];
    if (affected.length && !confirmDates) {
      setDateImpact({
        status: s,
        count: affected.length,
        names: affected.map((a) => a.student_name || "طالب"),
        from: old.start_date,
        to: n.start_date,
        end: n.end_date,
      });
      M("dates");
      return;
    }
    if (affected.length) {
      const now = new Date().toISOString();
      let nextId = Math.max(0, ...(db.notifications || []).map((x) => Number(x.id) || 0));
      affected.forEach((a) => {
        a.placement = { ...(a.placement || {}), start_date: n.start_date, end_date: n.end_date };
        a.schedule_changed_at = now;
        nextId += 1;
        db.notifications = [
          {
            id: nextId,
            student: a.student,
            title: tx("تعديل موعد تدريبك"),
            message: `عدّلت ${n.provider_name} ${tx("موعد تدريبك")} في «${n.title}»: يبدأ ${formatArabicDate(n.start_date)} وينتهي ${formatArabicDate(n.end_date)}.`,
            kind: "training",
            target_path: withCourse("/student/training-profile", a.course),
            is_read: false,
            created_at: now,
          },
          ...(db.notifications || []),
        ];
      });
    }
    db.opportunities = old ? db.opportunities.map((x) => (x === old ? n : x)) : [n, ...db.opportunities];
    if (!writeDemoDb(db)) {
      E(tx("تعذر حفظ الفرصة. مساحة التخزين ممتلئة؛ جرّب صورة أصغر أو أزل الصورة."));
      return;
    }
    close();
    setDateImpact(null);
    N(
      affected.length
        ? tx(
            `تم حفظ الفرصة وتحديث موعد ${affected.length} ${affected.length === 1 ? "طالب مقبول" : "طلاب مقبولين"} وإشعارهم`,
          )
        : s === "draft"
          ? tx("تم حفظ الفرصة كمسودة")
          : tx("تم نشر الفرصة بنجاح"),
    );
  };
  // Applications stay open, even after the training starts, until the seats are full or the provider closes them here.
  const setApplicationsOpen = (openNow) => {
    const db = readDemoDb();
    const o = db.opportunities.find((x) => String(x.id) === String(form.id) && String(x.provider) === String(id));
    if (!o) return;
    if (openNow && Number(o.free_seats ?? o.seats) <= 0) {
      E("المقاعد مكتملة. زد عدد المقاعد من التعديل ليُفتح التقديم.");
      return;
    }
    o.status = openNow ? "published" : "closed";
    o.status_display = statuses[o.status];
    o.closure_reason = openNow ? "" : tx("أغلقت جهة التدريب التقديم على هذه الفرصة.");
    if (!writeDemoDb(db)) {
      E(STORAGE_FULL_MESSAGE);
      return;
    }
    close();
    N(`${openNow ? "تم فتح التقديم على" : "تم إغلاق التقديم على"} «${form.title}»`);
  };
  const remove = () => {
    const db = readDemoDb();
    if (
      db.applications.some(
        (a) => String(a.placement?.opportunity ?? a.preferences?.[0]?.opportunity) === String(form.id),
      )
    ) {
      E(tx("لا يمكن حذف فرصة مرتبطة بطلبات طلاب."));
      return;
    }
    db.deletedOpportunityIds = [...(db.deletedOpportunityIds || []), String(form.id)];
    db.opportunities = db.opportunities.filter(
      (x) => !(String(x.id) === String(form.id) && String(x.provider) === String(id)),
    );
    if (!writeDemoDb(db)) {
      E(STORAGE_FULL_MESSAGE);
      return;
    }
    close();
    N(tx("تم حذف الفرصة"));
  };
  const shown = items.filter(
    (o) => (tab === "all" || status(o) === tab) && `${o.title} ${o.specialization_name}`.includes(q.trim()),
  );
  const details = (
    <>
      <section className={panel + " mb-4 flex flex-col gap-4 p-4 sm:flex-row sm:items-center"}>
        {form.image ? (
          <img src={form.image} alt={form.title} className="h-32 w-32 shrink-0 rounded-xl object-cover shadow-sm" />
        ) : (
          <span className="flex h-32 w-32 shrink-0 items-center justify-center rounded-xl bg-[#EAF0FC] text-[#103B9B]">
            <ImageIcon size={32} />
          </span>
        )}
        <div className="min-w-0">
          <Badge
            label={statuses[status(form)] || "مسودة"}
            tone={status(form) === "published" ? "green" : status(form) === "closed" ? "red" : "gray"}
          />
          <h3 className="mt-3 text-[18px] font-bold text-[#172338]">{form.title || tx("فرصة بدون عنوان")}</h3>
          <p className="mt-1 text-[13px] text-slate-500">
            {form.specialization_name || "—"}
            {displayValue(form, "supervisor_id") ? ` · المشرف: ${displayValue(form, "supervisor_id")}` : ""}
          </p>
        </div>
      </section>
      <section className={panel + " p-4"}>
        <h3 className="mb-4 font-bold text-[#103B9B]">{tx("معلومات التدريب")}</h3>
        <Info items={fields.map(([k, l, t]) => [tx(l), displayValue(form, k, t)])} />
      </section>
      <section className={panel + " mt-4 space-y-3 p-4"}>
        {[["description", tx("وصف التدريب")]].map(([k, l]) => (
          <div key={k}>
            <h3 className="font-bold text-[#103B9B]">{l}</h3>
            <p className="whitespace-pre-wrap text-[13px]">{form[k] || "—"}</p>
          </div>
        ))}
      </section>
    </>
  );
  return (
    <Page
      title={tx("فرص التدريب")}
      subtitle={tx("أدر فرص التدريب وتابع حالة النشر والمقاعد المتاحة.")}
      action={
        <button className={primary} onClick={() => open("edit")}>
          <Plus size={17} />
          {tx("إضافة فرصة ")}
        </button>
      }
    >
      <SearchFilterBox
        query={q}
        onQuery={Q}
        placeholder={tx("ابحث باسم الفرصة أو التخصص...")}
        value={tab}
        onChange={T}
        items={[
          ["all", "الكل"],
          ["published", "منشورة"],
          ["draft", "مسودات"],
          ["closed", "مغلقة"],
        ]}
      />
      <section className={panel + " overflow-hidden"}>
        {/* Phones: one compact card per opportunity (title, status, one line of facts, view). */}
        <ul className="m-0 list-none divide-y divide-slate-100 p-0 md:hidden">
          {shown.map((o) => (
            <li key={o.id} className="flex items-center gap-3 px-4 py-3">
              {o.image && <img src={o.image} alt="" className="h-12 w-12 shrink-0 rounded-lg object-cover" />}
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-3">
                  <b className="min-w-0 truncate text-[14px] leading-6 text-[#172033]">
                    {o.title || "مسودة بدون عنوان"}
                  </b>
                  <button
                    className={`${btnSm} shrink-0`}
                    onClick={() => open("detail", o)}
                    aria-label={`عرض ${o.title}`}
                  >
                    <Eye size={14} aria-hidden="true" />
                    عرض
                  </button>
                </div>
                <div className="mt-1.5 flex min-w-0 items-center gap-2">
                  <Badge
                    label={statuses[status(o)]}
                    tone={status(o) === "published" ? "green" : status(o) === "closed" ? "red" : "gray"}
                  />
                  <p className="m-0 min-w-0 truncate text-[12px] leading-5 text-slate-500">
                    {[
                      o.required_hours ? `${o.required_hours} ساعة` : "",
                      `${o.free_seats ?? o.seats ?? 0} مقاعد`,
                      o.application_deadline
                        ? `حتى ${formatArabicDate(o.application_deadline, { weekday: false })}`
                        : "",
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </div>
              </div>
            </li>
          ))}
        </ul>
        <div className="hidden overflow-x-auto md:block">
          <table className="rt w-full min-w-[680px] text-right text-[13px]">
            <thead className="bg-[#F0F4F9] text-slate-500">
              <tr>
                {[tx("الفرصة"), "المدة", "المقاعد المتاحة", "آخر موعد", "الحالة", "إجراءات"].map((x) => (
                  <th className="px-4 py-3 font-medium" key={x}>
                    {x}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {shown.map((o) => (
                <tr key={o.id} className="border-b border-slate-100">
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      {o.image && <img src={o.image} alt="" className="h-12 w-16 rounded-lg object-cover" />}
                      <div>
                        <b>{o.title || "مسودة بدون عنوان"}</b>
                        <p className="m-0 text-[12px] text-slate-500">{o.specialization_name}</p>
                      </div>
                    </div>
                  </td>
                  <td className="p-4">{o.required_hours || "—"} ساعة</td>
                  <td className="p-4">{o.free_seats ?? o.seats}</td>
                  <td className="p-4">{formatArabicDate(o.application_deadline, { weekday: false }) || "—"}</td>
                  <td className="p-4">
                    <Badge
                      label={statuses[status(o)]}
                      tone={status(o) === "published" ? "green" : status(o) === "closed" ? "red" : "gray"}
                    />
                  </td>
                  <td className="p-4">
                    <button className={btnSm} onClick={() => open("detail", o)}>
                      <Eye size={14} aria-hidden="true" />
                      عرض
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!shown.length && (
          <div className="py-16 text-center text-slate-500">
            <BriefcaseBusiness className="mx-auto mb-3" />
            <b>لا توجد نتائج مطابقة</b>
            <div className="mt-3">
              <button
                className={btn}
                onClick={() => {
                  Q("");
                  T("all");
                }}
              >
                مسح عوامل التصفية
              </button>
            </div>
          </div>
        )}
        <p className="px-4 py-3 text-[12px] text-slate-500">عدد السجلات المعروضة: {shown.length}</p>
      </section>
      {modal && (
        <Modal
          title={
            {
              edit: form.id ? tx("تعديل فرصة تدريب") : tx("إضافة فرصة تدريب"),
              detail: form.title,
              preview: "معاينة قبل النشر",
              publish: tx("تأكيد نشر الفرصة"),
              delete: tx("حذف فرصة التدريب"),
              dates: tx("تعديل موعد التدريب"),
              start: tx("بدء التدريب"),
            }[modal]
          }
          onClose={close}
          wide={["edit", "detail", "preview"].includes(modal)}
        >
          {modal === "edit" ? (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                {fields.map(([k, l, t]) => (
                  <div key={k} className="text-[13px]">
                    <label htmlFor={"opp-" + k} className="block">
                      {tx(l)}
                      {requiredKeys.includes(k) || (k === "location" && form.mode === "حضوري") ? " *" : " (اختياري)"}
                    </label>
                    <div className="mt-2">
                      {t === "date" ? (
                        <ArabicDatePicker
                          id={"opp-" + k}
                          value={form[k]}
                          onChange={(v) => setField(k, v)}
                          error={fieldErrors[k]}
                          placeholder={
                            {
                              start_date: tx("اختر تاريخ بدء التدريب"),
                              end_date: tx("اختر تاريخ انتهاء التدريب"),
                              application_deadline: "اختر آخر موعد للتقديم",
                            }[k]
                          }
                          min={k === "end_date" ? form.start_date || undefined : undefined}
                          max={k === "application_deadline" ? form.start_date || undefined : undefined}
                        />
                      ) : t === "time" ? (
                        <TimeWheelPicker
                          id={"opp-" + k}
                          value={form[k]}
                          onChange={(v) => setField(k, v)}
                          error={fieldErrors[k]}
                          label={l}
                          placeholder={k === "start_time" ? "اختر بداية الدوام" : "اختر نهاية الدوام"}
                          initial={k === "start_time" ? "08:00" : "14:00"}
                        />
                      ) : k === "supervisor_id" ? (
                        <select
                          id={"opp-" + k}
                          aria-invalid={!!fieldErrors[k]}
                          disabled={!form.specialization_name}
                          className={
                            control +
                            " disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-400" +
                            (fieldErrors[k] ? " !border-red-400" : "")
                          }
                          value={form.supervisor_id}
                          onChange={(e) => setField(k, e.target.value)}
                        >
                          <option value="">
                            {!form.specialization_name
                              ? "اختر التخصص أولاً"
                              : supervisorChoices.length
                                ? "اختر المشرف الميداني"
                                : "لا يوجد مشرف لهذا التخصص"}
                          </option>
                          {supervisorChoices.map((x) => (
                            <option key={x.id} value={x.id}>
                              {x.name} — {x.title}
                            </option>
                          ))}
                        </select>
                      ) : ["specialization_name", "mode", "period"].includes(k) ? (
                        <select
                          id={"opp-" + k}
                          aria-invalid={!!fieldErrors[k]}
                          className={control + (fieldErrors[k] ? " !border-red-400" : "")}
                          value={form[k]}
                          onChange={(e) => setField(k, e.target.value)}
                        >
                          <option value="">
                            {k === "mode" ? tx("اختر نمط التدريب") : k === "period" ? "اختر الفترة" : "اختر التخصص"}
                          </option>
                          {(k === "mode" ? TRAINING_MODES : k === "period" ? TRAINING_PERIODS : specialtyChoices).map(
                            (x) => (
                              <option key={x} value={x}>
                                {x}
                              </option>
                            ),
                          )}
                        </select>
                      ) : (
                        <input
                          id={"opp-" + k}
                          aria-invalid={!!fieldErrors[k]}
                          dir={t ? undefined : "auto"}
                          step={k === "required_hours" ? "any" : undefined}
                          className={control + (fieldErrors[k] ? " !border-red-400" : "")}
                          type={t || "text"}
                          min={k === "seats" ? 1 : k === "required_hours" ? 0 : undefined}
                          value={form[k]}
                          onChange={(e) => setField(k, e.target.value)}
                        />
                      )}
                    </div>
                    {k === "specialization_name" && kind === "workshop" && !specialtyChoices.length && (
                      <span className="mt-1 block text-[11px] text-amber-700">
                        الورشات لتخصصي «الهيدروليك والنيوماتيك» و«إلكترونيات صناعية وتحكم». أضف أحدهما إلى تخصصات جهتكم
                        من «ملف الجهة» أولاً.
                      </span>
                    )}
                    {k === "supervisor_id" && !fieldErrors[k] && (
                      <span className="mt-1 block text-[11px] text-slate-500">
                        {form.specialization_name
                          ? "يظهر المشرفون الذين يغطّون التخصص المختار فقط، ويُسند إليه الطلاب المقبولون تلقائياً."
                          : "يُفعَّل بعد اختيار التخصص المستهدف."}
                      </span>
                    )}
                    {fieldErrors[k] && <span className="mt-1 block text-xs text-red-700">{fieldErrors[k]}</span>}
                  </div>
                ))}
                <div className="sm:col-span-2">
                  <p className="mb-2 text-[13px] font-semibold">{tx("صورة الفرصة التدريبية (اختياري)")}</p>
                  {form.image ? (
                    <div className="flex flex-wrap items-center gap-4 rounded-xl border border-[#DCE3ED] bg-[#F8FAFC] p-3">
                      <img
                        src={form.image}
                        alt={tx("معاينة صورة الفرصة")}
                        className="h-24 w-24 rounded-lg object-cover shadow-sm"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-[12px] font-bold text-[#334155]">تم اقتصاص الصورة وتجهيزها</p>
                        <p className="mt-1 text-[11px] text-slate-500">
                          مربعة{" "}
                          <span dir="ltr">
                            {IMAGE_SIZE} × {IMAGE_SIZE}
                          </span>{" "}
                          {tx("بكسل — تظهر بشكل مناسب في تفاصيل الفرصة وبطاقات الطلاب. ")}
                        </p>
                        <div className="mt-2 flex flex-wrap gap-2">
                          <button
                            type="button"
                            className="rounded-lg border border-[#DCE3ED] bg-white px-3 py-1.5 text-[11px] font-semibold text-[#103B9B] hover:border-[#103B9B]"
                            onClick={() => setCropSrc(form.image)}
                          >
                            إعادة الاقتصاص
                          </button>
                          <button
                            type="button"
                            className="rounded-lg px-3 py-1.5 text-[11px] font-semibold text-red-600 hover:bg-red-50"
                            onClick={() => F((prev) => ({ ...prev, image: "" }))}
                          >
                            إزالة الصورة
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <FileDropZone
                      accept="image/jpeg,image/png,image/webp"
                      onFile={pickImage}
                      icon={ImageIcon}
                      title="لم يتم اختيار صورة"
                      hint="JPG أو PNG أو WebP حتى 5 ميجابايت — ستتمكن من اقتصاصها قبل الحفظ"
                      buttonLabel="رفع صورة"
                    />
                  )}
                </div>
                {[["description", tx("وصف التدريب")]].map(([k, l]) => (
                  <label key={k} className="sm:col-span-2 text-[13px]">
                    {l}
                    <textarea
                      dir="auto"
                      rows={3}
                      className={control + " mt-2"}
                      value={form[k]}
                      onChange={(e) => F({ ...form, [k]: e.target.value })}
                    />
                  </label>
                ))}
              </div>
              <div className="mt-5 flex flex-wrap gap-2">
                <button
                  className={primary}
                  onClick={() => {
                    if (valid()) M("publish");
                  }}
                >
                  {tx("نشر الفرصة ")}
                </button>
                <button
                  className={btn}
                  onClick={() => {
                    if (valid()) M("preview");
                  }}
                >
                  معاينة قبل النشر
                </button>
                <button className={btn} onClick={() => save("draft")}>
                  حفظ كمسودة
                </button>
                <button className={btn} onClick={close}>
                  إلغاء
                </button>
              </div>
            </>
          ) : modal === "detail" || modal === "preview" ? (
            <>
              {details}
              <div className="mt-5 flex flex-wrap gap-2">
                {modal === "preview" ? (
                  <>
                    <button
                      className={primary}
                      onClick={() => {
                        if (valid()) M("publish");
                      }}
                    >
                      {tx("نشر الفرصة ")}
                    </button>
                    <button className={btn} onClick={() => M("edit")}>
                      العودة للتعديل
                    </button>
                  </>
                ) : (
                  <>
                    {(() => {
                      const waiting = linkedStudents(readDemoDb(), form.id).length;
                      return waiting ? (
                        <button
                          className={primary}
                          onClick={() => {
                            E("");
                            M("start");
                          }}
                        >
                          {tx("بدء التدريب")} ({waiting})
                        </button>
                      ) : null;
                    })()}
                    {["published", "closed"].includes(status(form)) && (
                      <button className={btn} onClick={() => setApplicationsOpen(status(form) === "closed")}>
                        {status(form) === "closed" ? "فتح التقديم" : "إغلاق التقديم"}
                      </button>
                    )}
                    <button className={btn} onClick={() => M("edit")}>
                      {tx("تعديل الفرصة ")}
                    </button>
                    <button className={danger} onClick={() => M("delete")}>
                      {tx("حذف الفرصة ")}
                    </button>
                  </>
                )}
              </div>
            </>
          ) : modal === "start" ? (
            (() => {
              const students = linkedStudents(readDemoDb(), form.id);
              const today = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
              const early = form.start_date && String(form.start_date) > today;
              return (
                <div className="space-y-4 text-[13px] text-slate-600">
                  <p>
                    {kind === "workshop" ? "ستبدأ الورشة" : "سيبدأ التدريب"} الآن لجميع الطلاب المقبولين في «
                    <strong className="text-[#103B9B]">{form.title}</strong>» (<strong>{students.length}</strong>{" "}
                    {students.length === 1 ? "طالب" : "طلاب"}).
                  </p>
                  <ul className="max-h-48 space-y-1.5 overflow-y-auto rounded-lg bg-slate-50 p-3">
                    {students.map((a) => (
                      <li key={a.id} className="flex items-center gap-2 text-[12px] text-slate-700">
                        <span className="h-1.5 w-1.5 rounded-full bg-[#103B9B]" />
                        {a.student_name || "طالب"}
                      </li>
                    ))}
                  </ul>
                  <p className="rounded-lg bg-[#F5F8FF] p-3 text-[12px] text-[#334155]">
                    تتحول حالتهم إلى «قيد التدريب»، وتُفتح لهم متابعة التدريب ورفع الاستمارة فوراً، ويصل كل طالب إشعار.
                    {early ? ` وسيُعتمد تاريخ اليوم بداية للتدريب بدلاً من ${formatArabicDate(form.start_date)}.` : ""}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <button className={primary} onClick={startTraining}>
                      {tx("تأكيد بدء التدريب ")}
                    </button>
                    <button className={btn} onClick={() => M("detail")}>
                      إلغاء
                    </button>
                  </div>
                </div>
              );
            })()
          ) : modal === "dates" && dateImpact ? (
            <div className="space-y-4 text-[13px] text-slate-600">
              <p>
                يوجد <strong className="text-[#103B9B]">{dateImpact.count}</strong>{" "}
                {dateImpact.count === 1
                  ? tx(
                      "طالب مقبول على هذه الفرصة لم يبدأ تدريبه بعد. سيتغيّر موعد تدريبه تلقائياً ويصله إشعار بالموعد الجديد.",
                    )
                  : tx(
                      "طلاب مقبولين على هذه الفرصة لم يبدأ تدريبهم بعد. سيتغيّر موعد تدريبهم تلقائياً ويصلهم إشعار بالموعد الجديد.",
                    )}
              </p>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-lg bg-slate-50 p-3">
                  <p className="text-[11px] text-slate-500">موعد البدء الحالي</p>
                  <p className="mt-1 font-bold text-slate-700 line-through decoration-slate-400">
                    {formatArabicDate(dateImpact.from) || "—"}
                  </p>
                </div>
                <div className="rounded-lg bg-[#EEF3FF] p-3">
                  <p className="text-[11px] text-slate-500">موعد البدء الجديد</p>
                  <p className="mt-1 font-bold text-[#103B9B]">{formatArabicDate(dateImpact.to)}</p>
                </div>
              </div>
              <p className="text-[12px] text-slate-500">الطلاب: {dateImpact.names.join("، ")}</p>
              <p className="rounded-lg bg-orange-50 p-3 text-[12px] text-orange-800">
                الطلاب الذين بدأ تدريبهم فعلاً لا تتغيّر مواعيدهم.
              </p>
              <div className="flex flex-wrap gap-2">
                <button className={primary} onClick={() => save(dateImpact.status, true)}>
                  تأكيد وتحديث المواعيد
                </button>
                <button
                  className={btn}
                  onClick={() => {
                    setDateImpact(null);
                    M("edit");
                  }}
                >
                  العودة للتعديل
                </button>
              </div>
            </div>
          ) : (
            <>
              <p className="text-[14px] text-slate-600">
                {modal === "delete"
                  ? tx("هل تريد حذف الفرصة؟ لا يمكن التراجع عن الحذف.")
                  : tx("ستصبح الفرصة متاحة للطلاب للتقديم عليها.")}
              </p>
              <div className="mt-5 flex gap-2">
                <button
                  className={modal === "delete" ? danger : primary}
                  onClick={() => (modal === "delete" ? remove() : save("published"))}
                >
                  {modal === "delete" ? tx("حذف الفرصة") : "تأكيد النشر"}
                </button>
                <button className={btn} onClick={() => M(modal === "delete" ? "detail" : "edit")}>
                  إلغاء
                </button>
              </div>
            </>
          )}
          {error && (
            <p role="alert" className="mt-3 text-sm text-red-700">
              {error}
            </p>
          )}
        </Modal>
      )}
      {cropSrc && (
        <ImageCropModal
          src={cropSrc}
          aspect={IMAGE_ASPECT}
          outputWidth={IMAGE_SIZE}
          title={tx("اقتصاص صورة الفرصة")}
          onCancel={() => setCropSrc("")}
          onConfirm={(data) => {
            F((prev) => ({ ...prev, image: data }));
            setCropSrc("");
          }}
        />
      )}
      {notice && (
        <div
          role="status"
          className="fixed bottom-6 left-6 z-[100] rounded-xl border border-green-200 bg-white p-4 text-green-800 shadow-lg"
        >
          {notice}
          <button className="mr-4" onClick={() => N("")}>
            ×
          </button>
        </div>
      )}
    </Page>
  );
}

export default function Opportunities({ kind = "training" }) {
  // The organization offers only the other kind: its page is the one to show.
  if (!myOffers().includes(kind))
    return <Navigate to={`/training-provider/${kind === "workshop" ? "opportunities" : "workshops"}`} replace />;
  return <DemoOpportunities kind={kind} />;
}
