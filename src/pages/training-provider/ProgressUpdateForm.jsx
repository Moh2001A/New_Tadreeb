import { useState } from "react";
import { AlertCircle, Clock3 } from "lucide-react";
import { PERFORMANCE_RATINGS, nextPeriodLabel, progressUpdates, recordedHours } from "../../services/trainingProgress";

const UNITS = [["week", "أسبوعي"], ["month", "شهري"], ["custom", "فترة أخرى"]];
const field = "min-h-[44px] w-full rounded-[8px] border border-[#E0E7F2] bg-white px-3 py-2 text-[13px] outline-none focus:border-[#103B9B]";

/** The provider records the hours a student completed in a period. */
export default function ProgressUpdateForm({ application, requiredHours, onSubmit, onCancel }) {
  const done = recordedHours(application);
  const remaining = Math.max(0, requiredHours - done);
  const lastUnit = progressUpdates(application)[0]?.unit || "week";
  const [unit, setUnit] = useState(lastUnit);
  const [period, setPeriod] = useState(() => nextPeriodLabel(application, lastUnit));
  const [hours, setHours] = useState("");
  const [rating, setRating] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");

  const value = Number(hours);
  const valid = hours !== "" && Number.isFinite(value) && value > 0;
  const after = Math.min(requiredHours, done + (valid ? value : 0));
  const percent = requiredHours ? Math.round((after / requiredHours) * 100) : 0;

  const submit = () => {
    if (!period.trim()) { setError("اكتب اسم الفترة (مثال: الأسبوع 2)."); return; }
    if (!valid) { setError("أدخل عدد ساعات أكبر من صفر."); return; }
    if (value > remaining) { setError(`المتبقي للطالب ${remaining} ساعة فقط.`); return; }
    onSubmit({ unit, period: period.trim(), hours: Math.round(value * 10) / 10, rating, note: note.trim() });
  };

  return (
    <div className="space-y-4 text-right text-[13px]">
      <div className="rounded-[10px] bg-[#F5F8FF] p-4">
        <div className="mb-2 flex items-center justify-between gap-2"><span className="font-semibold text-[#263449]">الساعات المنجزة</span><b dir="ltr" className="text-[#103B9B]">{after} / {requiredHours}</b></div>
        <div className="h-2 overflow-hidden rounded-full bg-[#DCE5F5]"><div className="h-full rounded-full bg-[#103B9B] transition-all" style={{ width: `${percent}%` }} /></div>
        <p className="mt-2 text-[11px] text-[#64748B]">مسجّل حتى الآن {done} ساعة، والمتبقي {remaining} ساعة.</p>
      </div>
      {remaining === 0 ? <p className="rounded-lg bg-emerald-50 p-3 text-[12px] text-emerald-800">أكمل الطالب الساعات المطلوبة. يمكنك الآن تقييمه وإنهاء التدريب.</p> : <>
        <div>
          <p className="mb-2 font-semibold">نوع التحديث</p>
          <div className="flex flex-wrap gap-2">{UNITS.map(([key, label]) => <button key={key} type="button" aria-pressed={unit === key} onClick={() => { setUnit(key); setPeriod(nextPeriodLabel(application, key)); setError(""); }} className={`h-9 rounded-[8px] border px-4 text-[12px] font-semibold transition ${unit === key ? "border-[#103B9B] bg-[#103B9B] text-white" : "border-[#DCE3EC] bg-white text-[#475569] hover:bg-slate-50"}`}>{label}</button>)}</div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block">الفترة *<input className={field + " mt-2"} value={period} onChange={(e) => { setPeriod(e.target.value); setError(""); }} placeholder="مثال: الأسبوع 2" /></label>
          <label className="block">الساعات المنجزة في الفترة *<div className="relative mt-2"><input className={field + " pl-12"} type="number" inputMode="decimal" min="0.5" step="0.5" max={remaining} value={hours} onChange={(e) => { setHours(e.target.value); setError(""); }} placeholder="0" /><span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[11px] text-[#94A3B8]">ساعة</span></div></label>
        </div>
        <label className="block">تقدير الأداء في الفترة (اختياري)<select className={field + " mt-2"} value={rating} onChange={(e) => setRating(e.target.value)}><option value="">بدون تقدير</option>{PERFORMANCE_RATINGS.map((r) => <option key={r} value={r}>{r}</option>)}</select></label>
        <label className="block">ملاحظات للطالب (اختياري)<textarea rows={3} className={field + " mt-2"} value={note} onChange={(e) => setNote(e.target.value)} placeholder="ما أنجزه الطالب في هذه الفترة..." /></label>
      </>}
      {error && <p role="alert" className="flex items-center gap-1 text-[12px] text-red-600"><AlertCircle size={14} />{error}</p>}
      <div className="flex flex-wrap gap-2">
        {remaining > 0 && <button type="button" onClick={submit} className="inline-flex h-11 items-center gap-2 rounded-[8px] bg-[#103B9B] px-5 text-[13px] font-bold text-white transition hover:bg-[#0A2C78]"><Clock3 size={16} />حفظ التحديث</button>}
        <button type="button" onClick={onCancel} className="inline-flex h-11 items-center rounded-[8px] border border-[#DCE3EC] px-5 text-[13px] font-semibold text-[#334155] hover:bg-slate-50">{remaining > 0 ? "إلغاء" : "إغلاق"}</button>
      </div>
    </div>
  );
}
