import { useState } from "react";
import { Search } from "lucide-react";
import Dialog from "./Dialog";
import { mergeSuggestedOrganization, mergeTargets } from "../../services/suggestedOrganizations";
import { nameKey } from "../../services/organizationMatching";
import { useOneAtATime } from "../../utils/useOneAtATime";

const STATE = {
  pending: "بانتظار قرارك",
  shown: "ظاهرة للطلاب",
  hidden: "مخفية",
  registered: "مسجّلة في البوابة",
};
const WHY = { phone: "نفس رقم التواصل", name: "اسم مشابه" };

/** The supervisor chooses the right organization, and `item` becomes another name of it. */
export default function MergeOrganizationDialog({ item, onClose }) {
  const [targets] = useState(() => mergeTargets(item));
  const [chosen, setChosen] = useState(() => (targets[0]?.why ? targets[0].key : ""));
  const [query, setQuery] = useState("");
  const [show, setShow] = useState(true);
  const [error, setError] = useState("");
  const [saving, once] = useOneAtATime();

  const target = targets.find((row) => row.key === chosen);
  const text = nameKey(query);
  const visible = targets.filter((row) => row.key === chosen || nameKey(row.name).includes(text));

  const merge = async () => {
    setError("");
    try {
      await mergeSuggestedOrganization(item, target, { show });
      onClose();
    } catch (problem) {
      setError(problem.message);
    }
  };

  return (
    <Dialog title={`دمج «${item.name}»`} onClose={onClose} width="max-w-[520px]">
      <p className="m-0 mb-4 text-[12px] leading-6 text-[#64748B]">
        اختر الجهة الصحيحة. تبقى هي بنفس اسمها وبياناتها، ويُحفظ «{item.name}» كاسم آخر لها، فلا يتكرر إذا كتبه طالب مرة
        ثانية.
      </p>
      {targets.length > 5 && (
        <label className="relative mb-3 block">
          <Search size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#94A3B8]" aria-hidden="true" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="ابحث باسم الجهة..."
            aria-label="ابحث باسم الجهة"
            className="h-[42px] w-full rounded-lg border border-[#DCE3EC] pl-4 pr-10 text-[12px] outline-none focus:border-[#103B9B]"
          />
        </label>
      )}
      {visible.length ? (
        <div role="radiogroup" aria-label="الجهة الصحيحة" className="max-h-[300px] space-y-2 overflow-y-auto">
          {visible.map((row) => (
            <label
              key={row.key}
              className={`flex cursor-pointer items-center gap-3 rounded-lg border px-3 py-2.5 ${row.key === chosen ? "border-[#103B9B] bg-[#F4F7FE]" : "border-[#E0E7F2] hover:bg-slate-50"}`}
            >
              <input
                type="radio"
                name="merge-target"
                checked={row.key === chosen}
                onChange={() => setChosen(row.key)}
                className="h-4 w-4 shrink-0 accent-[#103B9B]"
              />
              <span className="min-w-0 flex-1">
                <b className="block text-[13px] text-[#172033] [overflow-wrap:anywhere]">{row.name}</b>
                <span className="block text-[11px] leading-5 text-[#64748B]">
                  {[STATE[row.state], row.location].filter(Boolean).join(" · ")}
                </span>
              </span>
              {row.why && (
                <span className="shrink-0 rounded-lg bg-[#FFF3C4] px-2 py-0.5 text-[11px] text-[#A16207]">
                  {WHY[row.why]}
                </span>
              )}
            </label>
          ))}
        </div>
      ) : (
        <p className="m-0 rounded-lg bg-slate-50 p-4 text-center text-[12px] text-[#64748B]">
          {targets.length ? "لا توجد جهة بهذا الاسم." : "لا توجد جهات أخرى للدمج معها."}
        </p>
      )}
      {target?.state === "pending" && (
        <label className="mt-4 flex items-center gap-2 text-[12px] text-[#334155]">
          <input
            type="checkbox"
            checked={show}
            onChange={(event) => setShow(event.target.checked)}
            className="h-4 w-4 accent-[#103B9B]"
          />
          إظهار «{target.name}» للطلاب بعد الدمج
        </label>
      )}
      {target?.state === "registered" && (
        <p className="m-0 mt-4 text-[12px] leading-6 text-[#64748B]">
          ستُزال «{item.name}» من الجهات المقترحة، لأن «{target.name}» لها حساب وتنشر فرصها بنفسها.
        </p>
      )}
      {error && (
        <p role="alert" className="mb-0 mt-4 rounded-lg bg-red-50 p-3 text-[12px] text-red-700">
          {error}
        </p>
      )}
      <div className="mt-5 flex flex-wrap justify-center gap-2">
        <button
          type="button"
          disabled={!target || saving}
          onClick={() => once(merge)}
          className="h-[42px] rounded-lg bg-[#103B9B] px-6 text-[12px] font-semibold text-white transition hover:bg-[#0A2C78] disabled:opacity-50"
        >
          {saving ? "جارٍ الدمج..." : "تأكيد الدمج"}
        </button>
        <button
          type="button"
          onClick={onClose}
          className="h-[42px] rounded-lg border border-[#D7DFEA] px-5 text-[12px] text-[#334155]"
        >
          إلغاء
        </button>
      </div>
    </Dialog>
  );
}
