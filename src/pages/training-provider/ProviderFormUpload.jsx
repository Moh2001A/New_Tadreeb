import { useRef, useState } from "react";
import { AlertCircle, Download, FileText, Printer, Send, UploadCloud, X } from "lucide-react";
import { HIRING_OPTIONS, downloadEvaluationForm, printEvaluationForm } from "../../services/evaluationFormTemplate";

const field =
  "min-h-[44px] w-full rounded-[8px] border border-[#E0E7F2] bg-white px-3 py-2 text-[13px] outline-none focus:border-[#103B9B]";

/**
 * The provider downloads the official evaluation form, fills/signs/stamps it at the end of the
 * training, and uploads it to the administration. The provider does not grade the student here.
 */
export default function ProviderFormUpload({ student, plan, onSubmit, onCancel }) {
  const input = useRef(null);
  const [file, setFile] = useState(null);
  const [hiring, setHiring] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const formOptions = {
    plan,
    code: plan.codes.join(" / "),
    studentName: student.name,
    organization: student.placement?.provider_name || student.organization_name,
    startDate: student.placement?.start_date,
    endDate: student.placement?.end_date,
  };

  const choose = (picked) => {
    setError("");
    if (!picked) return;
    if (!/\.pdf$/i.test(picked.name) && picked.type !== "application/pdf") {
      setError("ارفع الاستمارة بصيغة PDF.");
      return;
    }
    if (picked.size > 10 * 1024 * 1024) {
      setError("حجم الملف يجب ألا يتجاوز 10 ميجابايت.");
      return;
    }
    setFile(picked);
  };

  const submit = async () => {
    if (!file) {
      setError("اختر ملف الاستمارة الموقّعة والمختومة.");
      return;
    }
    setBusy(true);
    // Keep a copy (small files) so the academic supervisor can open it in demo mode.
    const dataUrl =
      file.size <= 3 * 1024 * 1024
        ? await new Promise((resolve) => {
            const r = new FileReader();
            r.onload = () => resolve(String(r.result || ""));
            r.onerror = () => resolve("");
            r.readAsDataURL(file);
          })
        : "";
    setBusy(false);
    onSubmit({ name: file.name, size: file.size, dataUrl, hiring, note: note.trim() });
  };

  return (
    <div className="space-y-4 text-right text-[13px]">
      <p className="rounded-[10px] bg-[#F5F8FF] p-3 text-[12px] leading-6 text-[#334155]">
        في نهاية التدريب: حمّل «استمارة تقييم الطالب المتدرب»، عبّئ البنود العشرين، وقّعها واختمها، ثم ارفعها هنا. يراجعها
        المشرف الأكاديمي في الكلية ويعتمد نتيجة الطالب.
      </p>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => downloadEvaluationForm(formOptions)}
          className="inline-flex h-10 items-center gap-2 rounded-[8px] bg-[#103B9B] px-4 text-[12px] font-bold text-white hover:bg-[#0A2C78]"
        >
          <Download size={15} />
          تحميل الاستمارة
        </button>
        <button
          type="button"
          onClick={() => printEvaluationForm(formOptions)}
          className="inline-flex h-10 items-center gap-2 rounded-[8px] border border-[#103B9B] bg-white px-4 text-[12px] font-bold text-[#103B9B] hover:bg-[#F0F4FF]"
        >
          <Printer size={15} />
          طباعة الاستمارة
        </button>
      </div>

      <div
        role="button"
        tabIndex={0}
        onClick={() => input.current?.click()}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            input.current?.click();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          choose(e.dataTransfer.files?.[0]);
        }}
        className={`flex min-h-[130px] cursor-pointer flex-col items-center justify-center rounded-[11px] border-2 border-dashed p-5 text-center transition ${dragging ? "border-[#103B9B] bg-[#EEF3FF]" : "border-[#CBD5E1] hover:border-[#103B9B] hover:bg-[#F8FAFF]"}`}
      >
        <UploadCloud size={26} className="text-[#103B9B]" />
        <b className="mt-2 text-[13px] text-[#263449]">
          {dragging ? "أفلت الملف هنا" : "اسحب الاستمارة الموقّعة والمختومة هنا أو اضغط للاختيار"}
        </b>
        <span className="mt-1 text-[11px] text-[#94A3B8]">PDF · حتى 10 MB</span>
        <input
          ref={input}
          type="file"
          accept=".pdf,application/pdf"
          hidden
          onChange={(e) => {
            choose(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
      </div>
      {file && (
        <div className="flex items-center gap-2 rounded-lg border border-[#B9E7C8] bg-[#F0FDF4] px-3 py-2 text-[12px] text-[#166534]">
          <FileText size={16} />
          <span dir="auto" className="min-w-0 flex-1 truncate">
            {file.name}
          </span>
          <button
            type="button"
            aria-label="إزالة الملف"
            onClick={() => setFile(null)}
            className="rounded p-1 hover:bg-white"
          >
            <X size={15} />
          </button>
        </div>
      )}

      <div>
        <p className="mb-2 font-semibold">توصية الجهة بتوظيف الطالب (كما في الاستمارة)</p>
        <div className="flex flex-wrap gap-2">
          {HIRING_OPTIONS.map(([key, label]) => (
            <button
              key={key}
              type="button"
              aria-pressed={hiring === key}
              onClick={() => setHiring(hiring === key ? "" : key)}
              className={`h-9 rounded-[8px] border px-4 text-[12px] font-semibold transition ${hiring === key ? "border-[#103B9B] bg-[#103B9B] text-white" : "border-[#DCE3EC] bg-white text-[#475569] hover:bg-slate-50"}`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      <label className="block">
        ملاحظة للمشرف الأكاديمي (اختياري)
        <textarea
          rows={3}
          className={field + " mt-2"}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="مثال: أنهى الطالب فترة التدريب كاملة."
        />
      </label>
      {error && (
        <p role="alert" className="flex items-center gap-1 text-[12px] text-red-600">
          <AlertCircle size={14} />
          {error}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={busy}
          onClick={submit}
          className="inline-flex h-11 items-center gap-2 rounded-[8px] bg-[#103B9B] px-5 text-[13px] font-bold text-white transition hover:bg-[#0A2C78] disabled:opacity-60"
        >
          <Send size={16} />
          إرسال الاستمارة للإدارة
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="inline-flex h-11 items-center rounded-[8px] border border-[#DCE3EC] px-5 text-[13px] font-semibold text-[#334155] hover:bg-slate-50"
        >
          إلغاء
        </button>
      </div>
    </div>
  );
}
