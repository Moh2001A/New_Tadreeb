import { useEffect, useState } from "react";
import { AlertCircle, CheckCircle2, Eye, Info as InfoIcon, Plus, X } from "lucide-react";
import { Page, SearchBox, Badge, Info, btn, btnSm, primary, danger, control, panel } from "./ProviderPageUI";
import {
  currentTrainees,
  deleteSupervisor,
  getSupervisors,
  saveSupervisor,
  subscribeSupervisors,
  supervisorDeleteProblem,
} from "./supervisorsStore";
import { PROVIDER_SPECIALTIES } from "../../constants/providerSpecialties";
import { emailError, mobileError, MOBILE_HINT, MOBILE_PLACEHOLDER, sanitizeMobile } from "../../utils/formValidation";
import { createPortal } from "react-dom";
import MobileRows from "../../components/shared/MobileRows";

const blank = { name: "", title: "", department: "", email: "", phone: "", status: "active", capacity: 100 };

function Overlay({ title, subtitle, drawer = false, width = "720px", close, children }) {
  useEffect(() => {
    const f = (e) => {
      if (e.key === "Escape") close();
    };
    window.addEventListener("keydown", f);
    return () => window.removeEventListener("keydown", f);
  }, [close]);
  return createPortal(
    <div
      dir="rtl"
      className={
        "fixed inset-y-0 left-0 right-0 md:right-[280px] z-[190] flex bg-[#172033]/95 " +
        (drawer ? "justify-start" : "items-center justify-center p-4")
      }
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-label={title}
        style={{ maxWidth: width }}
        className={
          "flex w-full flex-col bg-white p-6 shadow-xl motion-safe:transition " +
          (drawer ? "h-full" : "max-h-[92dvh] rounded-2xl")
        }
      >
        <header className="mb-5 flex items-start justify-between gap-4">
          <div>
            <h2 className="text-[20px] font-bold text-[#103B9B]">{title}</h2>
            {subtitle && <p className="mt-2 text-[13px] text-slate-500">{subtitle}</p>}
          </div>
          <button aria-label="إغلاق" onClick={close} className="rounded-lg p-2 text-[#103B9B] hover:bg-slate-100">
            <X size={18} />
          </button>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
      </section>
    </div>,
    document.body,
  );
}

function FieldError({ children }) {
  return children ? (
    <p role="alert" className="mt-1.5 flex items-center gap-1 text-[11px] text-red-600">
      <AlertCircle size={12} />
      {children}
    </p>
  ) : null;
}

export default function Supervisors() {
  const [rows, R] = useState(getSupervisors),
    [people, P] = useState(currentTrainees),
    [q, Q] = useState(""),
    [mode, M] = useState(""),
    [id, I] = useState(null),
    [form, F] = useState(blank),
    [errors, setErrors] = useState({}),
    [err, E] = useState(""),
    [notice, N] = useState("");
  useEffect(() => {
    const reload = () => {
      R(getSupervisors());
      P(currentTrainees());
    };
    const a = subscribeSupervisors(reload);
    window.addEventListener("tadreeb-demo-data-changed", reload);
    window.addEventListener("storage", reload);
    return () => {
      a();
      window.removeEventListener("tadreeb-demo-data-changed", reload);
      window.removeEventListener("storage", reload);
    };
  }, []);
  const selected = rows.find((s) => s.id === id);
  const assigned = (s) =>
    people.filter((t) => (t.supervisorId ? String(t.supervisorId) === String(s.id) : t.supervisor === s.name));
  const active = (s) => s.status !== "inactive";
  const badge = (s) => <Badge label={active(s) ? "نشط" : "غير نشط"} tone={active(s) ? "green" : "gray"} />;
  const close = () => {
    M("");
    E("");
    setErrors({});
  };
  const success = (t) => {
    N(t);
    M("success");
    E("");
    setErrors({});
  };
  const edit = (s) => {
    I(s?.id || null);
    F(s ? { ...blank, ...s } : blank);
    E("");
    setErrors({});
    M("form");
  };
  const set = (k, v) => {
    F((old) => ({ ...old, [k]: v }));
    setErrors((old) => ({ ...old, [k]: "" }));
    E("");
  };

  function save(e) {
    e.preventDefault();
    const next = {};
    ["name", "title"].forEach((k) => {
      if (!String(form[k] || "").trim()) next[k] = "هذا الحقل مطلوب";
    });
    if (!form.department) next.department = "اختر التخصص";
    const emailProblem = emailError(form.email);
    if (emailProblem) next.email = emailProblem;
    const phoneProblem = mobileError(form.phone);
    if (phoneProblem) next.phone = phoneProblem;
    if (Object.keys(next).length) {
      setErrors(next);
      return;
    }
    const r = saveSupervisor({ ...form, phone: sanitizeMobile(form.phone) }, id);
    if (!r.ok) {
      if (r.errors) setErrors(r.errors);
      E(r.message || r.errors?.capacity || "");
      return;
    }
    success(id ? "تم حفظ تعديلات المشرف بنجاح." : "تمت إضافة المشرف الميداني بنجاح.");
  }

  const remove = () => {
    const r = deleteSupervisor(id);
    if (r.ok) success("تم حذف المشرف بنجاح.");
    else E(r.message);
  };

  const visible = rows.filter((s) => `${s.name} ${s.department}`.includes(q.trim()));
  const inputClass = (k) => `${control} mt-2 ${errors[k] ? "!border-red-400" : ""}`;
  const field = (k, label, props = {}) => (
    <label className="block text-[13px]">
      {label}
      <input
        aria-invalid={!!errors[k]}
        className={inputClass(k)}
        value={form[k]}
        onChange={(e) => set(k, e.target.value)}
        {...props}
      />
      <FieldError>{errors[k]}</FieldError>
    </label>
  );

  return (
    <Page
      breadcrumb="المشرفون"
      title="المشرفون الميدانيون"
      subtitle="أدر فريق الإشراف وتابع الطلاب المسندين إلى كل مشرف."
      action={
        <button className={primary} onClick={() => edit(null)}>
          <Plus size={16} />
          إضافة مشرف
        </button>
      }
    >
      <SearchBox value={q} onChange={Q} placeholder="ابحث باسم المشرف أو التخصص..." />
      <section className={panel + " mt-5 overflow-hidden"}>
        <MobileRows
          rows={visible.map((s) => ({
            key: s.id,
            title: s.name,
            badge: badge(s),
            details: [s.title, s.department, `${assigned(s).length} طلاب مسندون`],
            onClick: () => {
              I(s.id);
              M("details");
            },
          }))}
        />
        <div className="hidden overflow-x-auto md:block">
          <table className="rt w-full min-w-[640px] text-right text-[13px]">
            <thead className="bg-[#F0F4F9] text-slate-500">
              <tr>
                {["المشرف", "التخصص", "التواصل", "الطلاب المسندون", "الحالة", "إجراءات"].map((x) => (
                  <th key={x} className="px-4 py-3 font-medium">
                    {x}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {visible.map((s) => (
                <tr key={s.id} className="border-b border-slate-100">
                  <td className="p-4">
                    <b>{s.name}</b>
                    <p className="text-xs text-slate-500">{s.title}</p>
                  </td>
                  <td className="p-4">{s.department}</td>
                  <td className="p-4">
                    <b className="break-all">{s.email || "—"}</b>
                    <p dir="ltr" className="text-right text-xs text-slate-500">
                      {s.phone}
                    </p>
                  </td>
                  <td className="p-4">{assigned(s).length}</td>
                  <td className="p-4">{badge(s)}</td>
                  <td className="p-4">
                    <button
                      className={btnSm}
                      onClick={() => {
                        I(s.id);
                        M("details");
                      }}
                    >
                      <Eye size={14} aria-hidden="true" />
                      التفاصيل
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!visible.length && <p className="p-12 text-center text-slate-500">لا توجد سجلات مطابقة</p>}
        <p className="p-4 text-xs text-slate-500">عدد السجلات المعروضة: {visible.length}</p>
      </section>

      {mode === "details" && selected && (
        <Overlay
          drawer
          width="636px"
          title="تفاصيل المشرف"
          subtitle={`${selected.name} · ${selected.title}`}
          close={close}
        >
          <div className="flex min-h-full flex-col">
            <section className={panel + " p-5"}>
              <h3 className="mb-5 flex items-center gap-3 font-bold text-[#103B9B]">
                {selected.name}
                {badge(selected)}
              </h3>
              <Info
                items={[
                  ["الاسم الكامل", selected.name],
                  ["المسمى الوظيفي", selected.title],
                  ["التخصص", selected.department],
                  [
                    "رقم الجوال",
                    <span key="p" dir="ltr">
                      {selected.phone}
                    </span>,
                  ],
                  [
                    "البريد الإلكتروني",
                    <span key="e" className="break-all">
                      {selected.email}
                    </span>,
                  ],
                  ["الطلاب المسندون", String(assigned(selected).length)],
                ]}
              />
            </section>
            <div className="mt-auto flex gap-2 pt-6 max-sm:[&>button]:min-w-0 max-sm:[&>button]:flex-auto max-sm:[&>button]:whitespace-nowrap max-sm:[&>button]:!px-1.5 max-sm:[&>button]:!text-[12px]">
              <button className={primary} onClick={() => edit(selected)}>
                تعديل المشرف
              </button>
              <button className={btn} onClick={() => M("assigned")}>
                الطلاب المسندون
              </button>
              <button
                className={danger}
                onClick={() => {
                  E(supervisorDeleteProblem(selected));
                  M("delete");
                }}
              >
                حذف المشرف
              </button>
            </div>
          </div>
        </Overlay>
      )}

      {mode === "delete" && selected && (
        <Overlay width="520px" title="حذف المشرف" subtitle={`${selected.name} · ${selected.department}`} close={close}>
          {err ? (
            <p role="alert" className="rounded-lg bg-orange-50 p-3 text-[13px] leading-6 text-orange-800">
              {err}
            </p>
          ) : (
            <p className="text-[13px] leading-6 text-slate-600">
              هل تريد حذف المشرف <strong>{selected.name}</strong>؟ لا يمكن التراجع عن الحذف.
            </p>
          )}
          <div className="mt-5 flex gap-2">
            {!err && (
              <button className={danger} onClick={remove}>
                تأكيد الحذف
              </button>
            )}
            <button
              className={btn}
              onClick={() => {
                E("");
                M("details");
              }}
            >
              رجوع
            </button>
          </div>
        </Overlay>
      )}

      {mode === "form" && (
        <Overlay
          title={id ? "تعديل بيانات المشرف" : "إضافة مشرف ميداني"}
          subtitle="أدخل بيانات المشرف وحدد حالة حسابه."
          close={close}
        >
          <form onSubmit={save} noValidate>
            <div className="grid gap-4 sm:grid-cols-2">
              {field("name", "الاسم الكامل *", { autoComplete: "name" })}
              {field("title", "المسمى الوظيفي *")}
              <label className="block text-[13px]">
                التخصص *
                <select
                  aria-invalid={!!errors.department}
                  className={inputClass("department")}
                  value={form.department}
                  onChange={(e) => set("department", e.target.value)}
                >
                  <option value="">اختر التخصص</option>
                  {PROVIDER_SPECIALTIES.map((x) => (
                    <option key={x} value={x}>
                      {x}
                    </option>
                  ))}
                </select>
                <FieldError>{errors.department}</FieldError>
              </label>
              <label className="block text-[13px]">
                الحالة
                <select
                  className={control + " mt-2"}
                  value={form.status}
                  onChange={(e) => set("status", e.target.value)}
                >
                  <option value="active">نشط</option>
                  <option value="inactive">غير نشط</option>
                </select>
              </label>
              <label className="block text-[13px]">
                البريد الإلكتروني *
                <div className="relative">
                  <input
                    type="email"
                    dir="ltr"
                    autoComplete="email"
                    aria-invalid={!!errors.email}
                    placeholder="name@company.ps"
                    className={inputClass("email") + " text-right"}
                    value={form.email}
                    onChange={(e) => set("email", e.target.value.trim())}
                    onBlur={() => form.email && setErrors((o) => ({ ...o, email: emailError(form.email) }))}
                  />
                  {form.email && !emailError(form.email) && (
                    <CheckCircle2
                      size={16}
                      className="pointer-events-none absolute left-3 top-[calc(50%+4px)] -translate-y-1/2 text-green-600"
                    />
                  )}
                </div>
                <FieldError>{errors.email}</FieldError>
              </label>
              <label className="block text-[13px]">
                رقم الجوال *
                <div className="relative">
                  <input
                    type="tel"
                    dir="ltr"
                    inputMode="numeric"
                    maxLength={10}
                    autoComplete="tel"
                    aria-invalid={!!errors.phone}
                    placeholder={MOBILE_PLACEHOLDER}
                    className={inputClass("phone") + " text-right"}
                    value={form.phone}
                    onChange={(e) => set("phone", sanitizeMobile(e.target.value))}
                    onBlur={() => form.phone && setErrors((o) => ({ ...o, phone: mobileError(form.phone) }))}
                  />
                  {form.phone && !mobileError(form.phone) && (
                    <CheckCircle2
                      size={16}
                      className="pointer-events-none absolute left-3 top-[calc(50%+4px)] -translate-y-1/2 text-green-600"
                    />
                  )}
                </div>
                {errors.phone ? (
                  <FieldError>{errors.phone}</FieldError>
                ) : (
                  <p className="mt-1.5 text-[11px] text-slate-500">{MOBILE_HINT}</p>
                )}
              </label>
            </div>
            {id && (
              <p className="mt-4 text-xs text-slate-500">
                عدد الطلاب المسندين: {selected ? assigned(selected).length : 0}
              </p>
            )}
            {err && (
              <p role="alert" className="mt-3 text-sm text-red-600">
                {err}
              </p>
            )}
            <div className="mt-5 flex gap-2">
              <button className={primary} type="submit">
                {id ? "حفظ التعديلات" : "إضافة المشرف"}
              </button>
              <button className={btn} type="button" onClick={close}>
                إلغاء
              </button>
            </div>
          </form>
        </Overlay>
      )}

      {mode === "assigned" && selected && (
        <Overlay
          width="1020px"
          title="الطلاب المسندون"
          subtitle={`${selected.name} · ${selected.department}`}
          close={close}
        >
          <p className="mb-4 flex items-start gap-2 rounded-lg border border-[#DCE7F8] bg-[#F5F8FF] p-3 text-[12px] leading-6 text-[#334155]">
            <InfoIcon size={16} className="mt-1 shrink-0 text-[#103B9B]" />
            يُسند الطالب تلقائياً إلى المشرف الميداني المحدد في فرصة التدريب عند قبول طلبه من الجهة، لذلك لا يلزم إسناد
            يدوي.
          </p>
          <div className={panel + " overflow-hidden"}>
            <MobileRows
              rows={assigned(selected).map((t) => ({
                key: t.id,
                title: t.name,
                badge: (
                  <Badge
                    label={t.status === "active" ? "قيد التدريب" : "مقبول"}
                    tone={t.status === "active" ? "blue" : "green"}
                  />
                ),
                details: [t.opportunity],
              }))}
            />
            <div className="hidden overflow-x-auto md:block">
              <table className="rt w-full min-w-[560px] text-right text-sm">
                <thead className="bg-[#F0F4F9]">
                  <tr>
                    {["الطالب", "فرصة التدريب", "الحالة"].map((x) => (
                      <th key={x} className="p-3 font-medium text-slate-500">
                        {x}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {assigned(selected).map((t) => (
                    <tr key={t.id} className="border-b">
                      <td className="p-3">{t.name}</td>
                      <td>{t.opportunity}</td>
                      <td>
                        <Badge
                          label={t.status === "active" ? "قيد التدريب" : "مقبول"}
                          tone={t.status === "active" ? "blue" : "green"}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {!assigned(selected).length && (
              <p className="p-8 text-center text-[13px] text-slate-500">لا يوجد طلاب مسندون لهذا المشرف حالياً.</p>
            )}
            <p className="p-3 text-xs text-slate-500">عدد السجلات المعروضة: {assigned(selected).length}</p>
          </div>
        </Overlay>
      )}

      {mode === "success" && (
        <Overlay width="520px" title="تمت العملية بنجاح" close={close}>
          <p className="rounded-lg bg-green-100 p-3 text-sm font-semibold">{notice}</p>
          <div className="mt-5 flex justify-center">
            <button className={btn + " min-w-[120px]"} onClick={close}>
              تم
            </button>
          </div>
        </Overlay>
      )}
    </Page>
  );
}
