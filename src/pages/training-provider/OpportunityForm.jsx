import Opportunities from "./Opportunities";
import { DEMO_MODE } from "../../api/demoMode";
import { createPortal } from "react-dom";
import ProviderFooter from "../../components/training-provider/ProviderFooter";
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Save, Send, X, ChevronLeft, AlertCircle, Image as ImageIcon, Upload } from "lucide-react";
import Sidebar from "../../components/training-provider/Sidebar";
import Header from "../../components/training-provider/Header";
import { getProviderOpportunity, saveOpportunity, specialties } from "./opportunitiesStore";
import { getActiveProviderOrganization } from "../../services/providerOrganization";
import { getSupervisors } from "./supervisorsStore";
const blank = {
  title: "",
  specialty: "",
  mode: "حضوري",
  hours: "",
  capacity: "",
  supervisor: "",
  deadline: "",
  startDate: "",
  endDate: "",
  description: "",
  requirementsText: "",
  skillsText: "",
  image: "",
};
const control =
  "mt-2 h-[44px] w-full rounded-lg border border-[#E0E7F2] bg-white px-3 text-[13px] outline-none focus:border-[#103B9B]";
function Field({ label, required = false, children }) {
  return (
    <label className="block min-w-0 text-[13px] font-semibold text-[#172033]">
      {label} {required && <span className="text-red-600">*</span>}
      {children}
    </label>
  );
}
function LiveOpportunityForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const editing = Boolean(id);
  const [mobile, setMobile] = useState(false),
    [logout, setLogout] = useState(false),
    [notice, setNotice] = useState(""),
    [errors, setErrors] = useState({}),
    [form, setForm] = useState(blank);
  const existing = editing ? getProviderOpportunity(id) : null;
  const organization = getActiveProviderOrganization();
  const isApproved = organization?.status === "approved";
  const supervisors = getSupervisors();
  useEffect(() => {
    if (existing)
      setForm({
        ...existing,
        requirementsText: (existing.requirements || []).join("\n"),
        skillsText: (existing.skills || []).join("، "),
      });
  }, [id]);
  const change = (key, value) => {
    setForm((p) => ({ ...p, [key]: value }));
    setErrors((p) => ({ ...p, [key]: "" }));
  };
  const handleOpportunityImage = (file) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setNotice("يرجى اختيار صورة بصيغة JPG أو PNG أو WebP.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setNotice("حجم الصورة يجب ألا يتجاوز 5 ميجابايت.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => change("image", String(reader.result || ""));
    reader.readAsDataURL(file);
  };
  const submit = (publish) => {
    const errs = {};
    for (const k of [
      "title",
      "specialty",
      "mode",
      "hours",
      "capacity",
      "supervisor",
      "startDate",
      "endDate",
      "description",
    ])
      if (!String(form[k] || "").trim() && publish) errs[k] = "هذا الحقل مطلوب";
    if (form.hours && Number(form.hours) <= 0) errs.hours = "أدخل عدد ساعات صحيح";
    if (form.capacity && (!Number.isInteger(Number(form.capacity)) || Number(form.capacity) <= 0))
      errs.capacity = "أدخل عدد مقاعد صحيح";
    if (form.startDate && form.endDate && form.endDate < form.startDate) errs.endDate = "نهاية التدريب تسبق بدايته";
    if (form.deadline && form.startDate && form.deadline > form.startDate)
      errs.deadline = "آخر موعد للتقديم يجب ألا يكون بعد بداية التدريب";
    if (publish && !form.image) errs.image = "أرفق صورة للفرصة قبل النشر";
    if (publish && !isApproved) errs.publish = "لا يمكن نشر الفرصة قبل اعتماد الجهة";
    if (
      publish &&
      form.supervisor &&
      !supervisors.some((s) => s.name === form.supervisor) &&
      !(editing && existing?.supervisor === form.supervisor)
    )
      errs.supervisor = "اختر مشرفًا مسجلًا لدى جهة التدريب";
    setErrors(errs);
    if (Object.keys(errs).length) {
      if (errs.publish) setNotice(errs.publish);
      return;
    }
    const payload = {
      ...form,
      hours: Number(form.hours) || 0,
      capacity: Number(form.capacity) || 0,
      requirements: form.requirementsText
        .split("\n")
        .map((x) => x.trim())
        .filter(Boolean),
      skills: form.skillsText
        .split(/[,،]/)
        .map((x) => x.trim())
        .filter(Boolean),
    };
    delete payload.requirementsText;
    delete payload.skillsText;
    try {
      const result = saveOpportunity(payload, { publish });
      navigate(`/training-provider/opportunities/${result}`);
    } catch (error) {
      setNotice(error.message || "تعذر حفظ الفرصة.");
    }
  };
  const unavailable = (name) => setNotice(`صفحة «${name}» لم تُنفذ بعد.`);
  if (editing && !existing)
    return (
      <div dir="rtl" className="p-10 font-['Cairo']">
        هذه الفرصة غير موجودة.{" "}
        <button onClick={() => navigate("/training-provider/opportunities")} className="text-[#103B9B]">
          العودة للفرص
        </button>
      </div>
    );
  return (
    <div dir="rtl" className="flex h-dvh overflow-hidden bg-[#F8FAFC] font-['Cairo'] text-[#172033]">
      <Sidebar
        open={mobile}
        onClose={() => setMobile(false)}
        onLogout={() => setLogout(true)}
        onUnavailable={unavailable}
      />
      <div className="provider-page-scroll h-dvh min-h-0 min-w-0 flex-1 overflow-y-auto overflow-x-hidden">
        <Header onMenu={() => setMobile(true)} onLogout={() => setLogout(true)} onUnavailable={unavailable} />
        <main className="mx-auto w-full max-w-[1320px] px-4 pb-8 pt-5 sm:px-5 sm:pt-6 md:px-6 md:pt-7 xl:px-[40px] xl:pb-[40px] xl:pt-[14px] student-page-main">
          <div className="mb-[10px] flex flex-wrap items-center gap-[7px] text-[11px] font-medium leading-[20px] text-[#64748B] sm:text-[12px] xl:text-[13px]">
            <button onClick={() => navigate("/training-provider/dashboard")}>لوحة التحكم</button>
            <ChevronLeft size={14} className="mx-2 inline" />
            <button onClick={() => navigate("/training-provider/opportunities")}>فرص التدريب</button>
            <ChevronLeft size={14} className="mx-2 inline" />
            {editing ? "تعديل الفرصة" : "إضافة فرصة"}
          </div>
          <h1 className="font-bold m-0 text-[24px] font-bold leading-[1.4] text-[#172033] sm:text-[28px]">
            {editing ? "تعديل فرصة تدريب" : "إضافة فرصة تدريب"}
          </h1>
          <p className="m-0 mt-[6px] text-[13px] text-[#64748B]">
            أدخل بيانات الفرصة ثم احفظها كمسودة أو انشرها للطلاب.
          </p>
          {!isApproved && (
            <div className="mb-5 rounded-lg border border-[#F5D7A5] bg-[#FFF8E8] p-4 text-[12px] leading-7 text-[#8A5A12]">
              الجهة بانتظار اعتماد الإدارة. يمكنك حفظ الفرصة كمسودة، ولن يُسمح بالنشر قبل الاعتماد.
            </div>
          )}
          <section className="rounded-xl border border-[#E0E7F2] bg-white p-5 sm:p-7">
            <h2 className="mb-6 border-b border-[#E0E7F2] pb-4 text-[16px] font-bold text-[#103B9B]">بيانات الفرصة</h2>
            <div className="grid grid-cols-1 gap-x-6 gap-y-5 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Field label="عنوان الفرصة" required>
                  <input className={control} value={form.title} onChange={(e) => change("title", e.target.value)} />
                </Field>
                {errors.title && <p className="text-xs text-red-600">{errors.title}</p>}
              </div>
              <Field label="التخصص المستهدف" required>
                <select
                  className={control}
                  value={form.specialty}
                  onChange={(e) => change("specialty", e.target.value)}
                >
                  <option value="">اختر التخصص</option>
                  {specialties.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </Field>
              <Field label="نمط التدريب" required>
                <select className={control} value={form.mode} onChange={(e) => change("mode", e.target.value)}>
                  {["حضوري", "هجين", "عن بعد"].map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </Field>
              <Field label="عدد الساعات" required>
                <input
                  type="number"
                  min="1"
                  className={control}
                  value={form.hours}
                  onChange={(e) => change("hours", e.target.value)}
                />
              </Field>
              <Field label="عدد المقاعد" required>
                <input
                  type="number"
                  min="1"
                  className={control}
                  value={form.capacity}
                  onChange={(e) => change("capacity", e.target.value)}
                />
              </Field>
              <Field label="المشرف الميداني" required>
                <select
                  className={control}
                  value={form.supervisor}
                  onChange={(e) => change("supervisor", e.target.value)}
                >
                  <option value="">اختر المشرف</option>
                  {supervisors.map((s) => (
                    <option key={s.id} value={s.name}>
                      {s.name}
                    </option>
                  ))}
                  {form.supervisor && !supervisors.some((s) => s.name === form.supervisor) && (
                    <option value={form.supervisor}>{form.supervisor} (مشرف سابق)</option>
                  )}
                </select>
              </Field>
              <Field label="آخر موعد للتقديم">
                <input
                  type="date"
                  className={control}
                  value={form.deadline}
                  onChange={(e) => change("deadline", e.target.value)}
                />
              </Field>
              <Field label="بداية التدريب" required>
                <input
                  type="date"
                  className={control}
                  value={form.startDate}
                  onChange={(e) => change("startDate", e.target.value)}
                />
              </Field>
              <Field label="نهاية التدريب" required>
                <input
                  type="date"
                  className={control}
                  value={form.endDate}
                  onChange={(e) => change("endDate", e.target.value)}
                />
              </Field>
              <div className="sm:col-span-2">
                <Field label="صورة الفرصة" required>
                  <div className="mt-2 flex min-h-[78px] w-full flex-wrap items-center justify-between gap-3 rounded-lg border border-dashed border-[#CBD5E1] bg-[#F8FAFC] px-4 py-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[#E8EEF8] text-[#103B9B]">
                        {form.image ? (
                          <img src={form.image} alt="معاينة صورة الفرصة" className="h-full w-full object-cover" />
                        ) : (
                          <ImageIcon size={21} />
                        )}
                      </span>
                      <span className="min-w-0">
                        <span className="block text-[12px] font-semibold text-[#334155]">
                          {form.image ? "تم اختيار صورة الفرصة" : "لم يتم اختيار صورة"}
                        </span>
                        <span className="mt-1 block text-[11px] text-[#94A3B8]">
                          حتى 5 ميجابايت، JPG أو PNG أو WebP
                        </span>
                      </span>
                    </div>
                    <label className="inline-flex h-9 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#E0E7F2] bg-white px-3 text-[11px] font-semibold text-[#334155] transition hover:border-[#103B9B] hover:text-[#103B9B]">
                      <Upload size={15} />
                      رفع صورة
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        className="hidden"
                        onChange={(e) => {
                          handleOpportunityImage(e.target.files?.[0]);
                          e.target.value = "";
                        }}
                      />
                    </label>
                  </div>
                  {errors.image && <p className="mt-2 text-xs text-red-600">{errors.image}</p>}
                  {form.image && (
                    <button
                      type="button"
                      onClick={() => change("image", "")}
                      className="mt-2 text-[11px] text-red-600 hover:underline"
                    >
                      إزالة الصورة
                    </button>
                  )}
                </Field>
              </div>
              <div className="sm:col-span-2">
                <Field label="وصف الفرصة" required>
                  <textarea
                    rows={4}
                    className={`${control} h-auto py-3`}
                    value={form.description}
                    onChange={(e) => change("description", e.target.value)}
                  />
                </Field>
              </div>
              <div className="sm:col-span-2">
                <Field label="الشروط (شرط في كل سطر)">
                  <textarea
                    rows={4}
                    className={`${control} h-auto py-3`}
                    value={form.requirementsText}
                    onChange={(e) => change("requirementsText", e.target.value)}
                  />
                </Field>
              </div>
              <div className="sm:col-span-2">
                <Field label="المهارات (افصل بينها بفاصلة)">
                  <textarea
                    rows={3}
                    className={`${control} h-auto py-3`}
                    value={form.skillsText}
                    onChange={(e) => change("skillsText", e.target.value)}
                  />
                </Field>
              </div>
            </div>
            {Object.keys(errors).length > 0 && (
              <p className="mt-4 flex items-center gap-2 text-xs text-red-600">
                <AlertCircle size={15} />
                راجع الحقول المطلوبة والقيم المدخلة.
              </p>
            )}
          </section>
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => submit(true)}
                disabled={!isApproved}
                title={!isApproved ? "يجب اعتماد جهة التدريب أولًا" : undefined}
                className="flex h-11 items-center gap-2 rounded-lg bg-[#103B9B] px-5 text-[13px] text-white disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Send size={17} />
                {editing && existing.status === "published" ? "حفظ التعديلات" : "نشر الفرصة"}
              </button>
              <button
                onClick={() => submit(false)}
                className="flex h-11 items-center gap-2 rounded-lg border border-[#E0E7F2] bg-white px-5 text-[13px]"
              >
                <Save size={17} />
                {editing ? "حفظ" : "حفظ كمسودة"}
              </button>
            </div>
            <button
              onClick={() => navigate("/training-provider/opportunities")}
              className="flex h-11 items-center gap-2 rounded-lg border border-[#E0E7F2] bg-white px-5 text-[13px]"
            >
              <X size={17} />
              إلغاء
            </button>
          </div>
          <ProviderFooter />
        </main>
      </div>
      {logout &&
        createPortal(
          <div className="fixed inset-0 z-[90] grid place-items-center bg-black/40">
            <div className="rounded-xl bg-white p-7">
              <h2 className="font-bold">تسجيل الخروج</h2>
              <div className="mt-5 flex gap-3">
                <button
                  onClick={() => navigate("/training-provider/login")}
                  className="rounded bg-red-700 px-4 py-2 text-white"
                >
                  تسجيل الخروج
                </button>
                <button onClick={() => setLogout(false)}>إلغاء</button>
              </div>
            </div>
          </div>,
          document.body,
        )}
      {notice && (
        <div className="fixed bottom-5 left-5 rounded-lg bg-white p-4 shadow-xl">
          {notice}
          <button className="mr-3" onClick={() => setNotice("")}>
            ×
          </button>
        </div>
      )}
    </div>
  );
}

export default function OpportunityForm() {
  return DEMO_MODE ? <Opportunities /> : <LiveOpportunityForm />;
}
