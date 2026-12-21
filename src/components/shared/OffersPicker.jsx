import { BriefcaseBusiness, Lock, Wrench } from "lucide-react";
import { OFFERS } from "../../services/providerOffers";

/**
 * Checkbox cards: field training opportunities, workshops or both. `locks` holds why a kind cannot be removed;
 * `unavailable` holds why a kind cannot be chosen.
 */
export default function OffersPicker({ value, onChange, error, locks = {}, unavailable = {} }) {
  const toggle = (kind) => onChange(value.includes(kind) ? value.filter((entry) => entry !== kind) : [...value, kind]);

  return (
    <div role="group" aria-label="ما تقدّمه الجهة" className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      {OFFERS.map(({ kind, label }) => {
        const checked = value.includes(kind);
        const lock = checked ? locks[kind] : "";
        const off = checked ? "" : unavailable[kind] || "";
        const Icon = kind === "workshop" ? Wrench : BriefcaseBusiness;
        return (
          <label
            key={kind}
            className={`rounded-lg border p-3 transition ${
              checked
                ? "border-[#103B9B] bg-[#F5F8FF]"
                : off
                  ? "border-[#E2E8F0] bg-[#F8FAFC] opacity-70"
                  : error
                    ? "border-red-400 bg-white"
                    : "border-[#D7DFEB] bg-white"
            } ${lock || off ? "cursor-not-allowed" : "cursor-pointer hover:border-[#103B9B]"}`}
          >
            <span className="flex items-center gap-3">
              <input
                type="checkbox"
                checked={checked}
                disabled={Boolean(lock || off)}
                onChange={() => toggle(kind)}
                className="h-4 w-4 shrink-0 accent-[#103B9B]"
              />
              <Icon size={18} className="shrink-0 text-[#103B9B]" aria-hidden="true" />
              <span className="text-[13px] font-semibold text-[#172033]">{label}</span>
            </span>
            {lock && (
              <span className="mt-2 flex items-start gap-1.5 text-[11px] leading-6 text-[#64748B]">
                <Lock size={12} className="mt-1.5 shrink-0" aria-hidden="true" />
                لا يمكن إلغاؤها الآن: {lock}
              </span>
            )}
            {off && <span className="mt-2 block text-[11px] leading-6 text-[#64748B]">{off}</span>}
          </label>
        );
      })}
    </div>
  );
}
