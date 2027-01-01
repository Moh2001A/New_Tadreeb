import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { changeMyPassword } from "../../api/auth";
import { Page, Modal, btn, primary, control, panel } from "./ProviderPageUI";
import { getProviderProfile } from "./providerProfileStore";
import { getActiveProviderOrganizationId } from "../../services/providerOrganization";
import { isRecord, readJson, writeJson } from "../../services/storage";
import { toast } from "../../services/toast";
const defaults = { newRequests: true, messages: true, email: false };
const key = () => `cis-provider-settings-v1:${getActiveProviderOrganizationId()}`;
const read = () => ({ ...defaults, ...readJson(key(), {}, { accept: isRecord }) });
// A card's own button stands at its left end.
const cardButton = btn + " !flex ms-auto w-fit";

function Card({ title, children }) {
  return (
    <section className={panel + " p-5 space-y-4"}>
      <h2 className="text-[16px] font-bold text-[#0A2C78]">{title}</h2>
      {children}
    </section>
  );
}
function Toggle({ value, onChange, label, disabled = false }) {
  return (
    <button
      type="button"
      role="switch"
      aria-label={label}
      aria-checked={value}
      disabled={disabled}
      onClick={() => onChange(!value)}
      className={
        "relative h-6 w-11 shrink-0 rounded-full transition-colors " + (value ? "bg-[#103B9B]" : "bg-slate-200")
      }
    >
      <span
        className={"absolute top-1 h-4 w-4 rounded-full bg-white transition-all " + (value ? "right-1" : "left-1")}
      />
    </button>
  );
}
export default function Settings() {
  const navigate = useNavigate();
  const profile = getProviderProfile();
  const [modal, setModal] = useState("");
  const [prefs, setPrefs] = useState(read);
  const [draft, setDraft] = useState(prefs);
  const [pw, setPw] = useState({ current: "", next: "", confirm: "" });
  const [error, setError] = useState("");
  const close = () => {
    setModal("");
    setError("");
    setPw({ current: "", next: "", confirm: "" });
  };
  const save = () => {
    if (!writeJson(key(), draft)) {
      setError("تعذر حفظ التفضيلات");
      return;
    }
    setPrefs(draft);
    setModal("saved");
  };
  const submit = async (e) => {
    e.preventDefault();
    if (pw.next.length < 8) return setError("كلمة المرور الجديدة يجب ألا تقل عن 8 أحرف.");
    if (pw.next !== pw.confirm) return setError("كلمتا المرور غير متطابقتين.");
    try {
      await changeMyPassword(pw.current, pw.next);
      close();
      toast({ title: "تم تغيير كلمة المرور", tone: "success" });
    } catch (problem) {
      setError(problem.message);
    }
  };
  return (
    <>
      <Page title="الإعدادات" subtitle="إدارة حساب الشركة، كلمة المرور، والتفضيلات الأمنية.">
        <div className="grid gap-4 lg:grid-cols-2 items-start">
          <div className="space-y-4">
            <Card title="حساب الجهة">
              <div>
                <p className="text-xs text-slate-500">اسم الحساب</p>
                <p className="font-bold text-sm">{profile.name}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">البريد الإلكتروني</p>
                <p className="font-bold text-sm break-all">{profile.email}</p>
              </div>
              <label className="block text-sm">
                لغة الواجهة
                <select className={control + " mt-2"} value="ar" onChange={() => {}}>
                  <option value="ar">العربية</option>
                </select>
              </label>
              <button
                className={cardButton}
                onClick={() => navigate("/training-provider/profile", { state: { edit: true } })}
              >
                تعديل ملف الشركة
              </button>
            </Card>
            <Card title="تغيير كلمة المرور">
              <p className="text-sm text-slate-500">حدّث كلمة مرور حساب جهة التدريب للحفاظ على أمانه.</p>
              <button className={cardButton} onClick={() => setModal("password")}>
                تغيير كلمة المرور
              </button>
            </Card>
          </div>
          <div className="space-y-4">
            <Card title="تفضيلات الإشعارات">
              <p className="text-sm text-slate-500">إدارة تنبيهات الطلبات الجديدة والرسائل والبريد الإلكتروني.</p>
              <button
                className={cardButton}
                onClick={() => {
                  setDraft({ ...prefs });
                  setModal("prefs");
                }}
              >
                تعديل التفضيلات
              </button>
            </Card>
            <Card title="الأمان">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="font-bold text-sm">المصادقة الثنائية</p>
                  <p className="text-xs text-slate-500">تتطلب تفعيل خدمة الأمان في الخادم</p>
                </div>
                <Toggle label="المصادقة الثنائية غير متاحة" value={false} disabled />
              </div>
              <div>
                <p className="text-xs text-slate-500">الجلسة الحالية</p>
                <p className="text-sm font-bold">متصفح الويب · هذا الجهاز</p>
              </div>
            </Card>
          </div>
        </div>
      </Page>
      {modal === "prefs" && (
        <Modal title="تفضيلات الإشعارات" onClose={close}>
          <p className="mb-5 text-sm text-slate-500">اختر أنواع التنبيهات التي تريد استقبالها في حساب جهة التدريب.</p>
          <div className="space-y-5">
            {[
              ["newRequests", "طلبات التدريب الجديدة", "إشعار عند تقديم طالب على فرصة تدريب"],
              ["messages", "الرسائل الجديدة", "إشعار عند استلام رسالة من طالب أو مشرف أكاديمي"],
              ["email", "إشعارات البريد الإلكتروني", "إرسال نسخة من الإشعارات إلى بريد الشركة"],
            ].map(([k, t, d]) => (
              <div key={k} className="flex justify-between items-center gap-4">
                <div>
                  <p className="font-bold text-sm">{t}</p>
                  <p className="text-xs text-slate-500">{d}</p>
                </div>
                <Toggle label={t} value={draft[k]} onChange={(v) => setDraft((p) => ({ ...p, [k]: v }))} />
              </div>
            ))}
          </div>
          <p className="mt-4 text-xs text-slate-500">التفضيلات محفوظة محليًا؛ إرسال التنبيهات يتطلب الربط بالخادم.</p>
          {error && (
            <p role="alert" className="text-red-600">
              {error}
            </p>
          )}
          <div className="mt-6 btn-row">
            <button className={btn} onClick={close}>
              إلغاء
            </button>
            <button className={primary} onClick={save}>
              حفظ التفضيلات
            </button>
          </div>
        </Modal>
      )}
      {modal === "password" && (
        <Modal title="تغيير كلمة المرور" onClose={close}>
          <form onSubmit={submit} className="space-y-4">
            <p className="text-sm text-slate-500">أدخل كلمة المرور الحالية، ثم اختر كلمة مرور جديدة وأكدها.</p>
            {[
              ["current", "كلمة المرور الحالية"],
              ["next", "كلمة المرور الجديدة"],
              ["confirm", "تأكيد كلمة المرور"],
            ].map(([k, t]) => (
              <label key={k} className="block text-sm">
                {t}
                <input
                  required
                  type="password"
                  autoComplete={k === "current" ? "current-password" : "new-password"}
                  className={control + " mt-2"}
                  value={pw[k]}
                  onChange={(e) => setPw((p) => ({ ...p, [k]: e.target.value }))}
                />
              </label>
            ))}
            {error && (
              <p role="alert" className="text-sm text-red-600">
                {error}
              </p>
            )}
            <div className="btn-row">
              <button className={btn} type="button" onClick={close}>
                إلغاء
              </button>
              <button className={primary} type="submit">
                تحديث كلمة المرور
              </button>
            </div>
          </form>
        </Modal>
      )}
      {modal === "saved" && (
        <Modal title="تمت العملية بنجاح" onClose={close}>
          <p className="bg-green-100 text-green-800 rounded-lg p-3">تم حفظ تفضيلات الإشعارات محليًا.</p>
          <div className="mt-5 flex justify-center sm:justify-end">
            <button className={btn} onClick={close}>
              تم
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}
