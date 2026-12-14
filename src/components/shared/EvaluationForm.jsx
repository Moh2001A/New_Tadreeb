import { useState } from "react";
import { AlertCircle, Check, X } from "lucide-react";
import { PASSING_SCORE } from "../../services/trainingEvaluation";

function PassFail({ value, onChange, label }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-[#E0E7F2] bg-white px-4 py-3">
      <span className="text-[13px] font-bold text-[#263449]">{label}</span>
      <div className="flex gap-2" role="radiogroup" aria-label={label}>
        {[
          ["pass", "ناجح", Check, "border-emerald-600 bg-emerald-600 text-white"],
          ["fail", "راسب", X, "border-rose-600 bg-rose-600 text-white"],
        ].map(([key, text, Icon, active]) => (
          <button
            key={key}
            type="button"
            role="radio"
            aria-checked={value === key}
            onClick={() => onChange(key)}
            className={`inline-flex h-9 items-center gap-1.5 rounded-[8px] border px-4 text-[12px] font-bold transition ${value === key ? active : "border-[#DCE3EC] bg-white text-[#475569] hover:bg-slate-50"}`}
          >
            <Icon size={14} />
            {text}
          </button>
        ))}
      </div>
    </div>
  );
}

/**
 * Grade entry shared by the training provider and the administration.
 * plan: from getCoursePlan() — { kind: "score" | "pass", stages?: [{ code, label }], codes }.
 * onSubmit receives { kind, score?, result?, stages?, note }.
 */
export default function EvaluationForm({
  plan,
  submitLabel = "اعتماد النتيجة وإنهاء التدريب",
  onSubmit,
  onCancel,
  busy = false,
  hint,
}) {
  const [score, setScore] = useState("");
  const [result, setResult] = useState("");
  const [stages, setStages] = useState({});
  const [note, setNote] = useState("");
  const [error, setError] = useState("");

  const submit = () => {
    setError("");
    if (plan.stages) {
      const missing = plan.stages.filter(({ code }) => !stages[code]);
      if (missing.length) {
        setError(`حدد نتيجة ${missing.map((s) => s.code).join(" و ")}.`);
        return;
      }
      onSubmit({
        kind: "pass",
        stages: Object.fromEntries(plan.stages.map(({ code }) => [code, { result: stages[code] }])),
        note: note.trim(),
      });
      return;
    }
    if (plan.kind === "pass") {
      if (!result) {
        setError("حدد النتيجة: ناجح أو راسب.");
        return;
      }
      onSubmit({ kind: "pass", result, note: note.trim() });
      return;
    }
    const value = Number(score);
    if (score === "" || !Number.isFinite(value) || value < 0 || value > 100) {
      setError("أدخل علامة صحيحة من 0 إلى 100.");
      return;
    }
    onSubmit({ kind: "score", score: Math.round(value * 10) / 10, note: note.trim() });
  };

  const numeric = Number(score);
  const scoreValid = score !== "" && Number.isFinite(numeric) && numeric >= 0 && numeric <= 100;

  return (
    <div className="space-y-4 text-right">
      {plan.stages ? (
        <div className="space-y-2">
          {plan.stages.map(({ code, label }) => (
            <PassFail
              key={code}
              label={`${code} · ${label}`}
              value={stages[code]}
              onChange={(v) => {
                setStages((s) => ({ ...s, [code]: v }));
                setError("");
              }}
            />
          ))}
        </div>
      ) : plan.kind === "pass" ? (
        <PassFail
          label={plan.codes.join(" / ")}
          value={result}
          onChange={(v) => {
            setResult(v);
            setError("");
          }}
        />
      ) : (
        <div className="rounded-[10px] border border-[#E0E7F2] bg-white p-4">
          <label htmlFor="evaluation-score" className="text-[13px] font-bold text-[#263449]">
            العلامة النهائية ({plan.codes.join(" / ")})
          </label>
          <div className="mt-3 flex items-center gap-3">
            <input
              id="evaluation-score"
              type="number"
              inputMode="decimal"
              min={0}
              max={100}
              step="0.5"
              value={score}
              onChange={(e) => {
                setScore(e.target.value);
                setError("");
              }}
              className="h-11 w-28 rounded-[8px] border border-[#DCE3EC] px-3 text-center text-[16px] font-bold outline-none focus:border-[#103B9B]"
              placeholder="0"
            />
            <span className="text-[13px] text-[#64748B]">/ 100</span>
            {scoreValid && (
              <span
                className={`rounded-full px-3 py-1 text-[11px] font-bold ${numeric >= PASSING_SCORE ? "bg-emerald-100 text-emerald-700" : "bg-rose-100 text-rose-700"}`}
              >
                {numeric >= PASSING_SCORE ? "ناجح" : "راسب"}
              </span>
            )}
          </div>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-[#E6EAF0]">
            <div
              className="h-full rounded-full bg-[#103B9B] transition-all"
              style={{ width: `${scoreValid ? numeric : 0}%` }}
            />
          </div>
          <p className="mt-2 text-[11px] text-[#94A3B8]">علامة النجاح {PASSING_SCORE} من 100.</p>
        </div>
      )}
      <div>
        <label htmlFor="evaluation-note" className="mb-2 block text-[12px] font-semibold text-[#263449]">
          ملاحظات (اختياري)
        </label>
        <textarea
          id="evaluation-note"
          rows={4}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          className="block min-h-[104px] w-full resize-y rounded-[9px] border border-[#DCE3EC] bg-white p-3 text-[13px] leading-6 outline-none focus:border-[#103B9B]"
          placeholder="ملاحظات تظهر للطالب مع النتيجة..."
        />
      </div>
      {hint && <p className="rounded-[9px] bg-[#F5F8FF] p-3 text-[11px] leading-6 text-[#334155]">{hint}</p>}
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
          className="inline-flex h-11 items-center justify-center gap-2 rounded-[8px] bg-[#103B9B] px-5 text-[13px] font-bold text-white transition hover:bg-[#0A2C78] disabled:opacity-60"
        >
          <Check size={16} />
          {submitLabel}
        </button>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex h-11 items-center justify-center rounded-[8px] border border-[#DCE3EC] px-5 text-[13px] font-semibold text-[#334155] hover:bg-slate-50"
          >
            إلغاء
          </button>
        )}
      </div>
    </div>
  );
}
