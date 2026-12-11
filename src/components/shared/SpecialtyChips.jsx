import { Check } from "lucide-react";

/**
 * Multi-select specialty chips.
 * Selected: solid brand blue, white text, check mark. Hover on a selected chip keeps the
 * same blue family (darker shade + soft shadow) so the text never disappears.
 */
export default function SpecialtyChips({ options, value = [], onChange, error, ariaLabel = "التخصصات" }) {
  const toggle = (item) => {
    onChange(value.includes(item) ? value.filter((entry) => entry !== item) : [...value, item]);
  };

  return (
    <div role="group" aria-label={ariaLabel} className="flex flex-wrap gap-2">
      {options.map((item) => {
        const selected = value.includes(item);
        return (
          <button
            key={item}
            type="button"
            aria-pressed={selected}
            onClick={() => toggle(item)}
            className={[
              "inline-flex min-h-[38px] items-center gap-1.5 rounded-full border px-3.5 py-2 text-[12px] font-semibold",
              "outline-none transition-[background-color,border-color,box-shadow,color,transform] duration-200",
              "focus-visible:ring-2 focus-visible:ring-[#103B9B]/30 focus-visible:ring-offset-2",
              "motion-safe:hover:-translate-y-px",
              selected
                ? "border-transparent bg-[#103B9B] text-white shadow-[0_2px_6px_rgba(16,59,155,0.25)] hover:bg-[#0A2C78] hover:text-white hover:shadow-[0_6px_16px_rgba(9,55,154,0.35)]"
                : `bg-[#F1F5F9] text-[#475569] hover:border-[#9FB4E0] hover:bg-[#EAF0FC] hover:text-[#103B9B] ${error ? "border-red-300" : "border-[#DCE3ED]"}`,
            ].join(" ")}
          >
            {selected && <Check size={14} strokeWidth={2.6} aria-hidden="true" />}
            {item}
          </button>
        );
      })}
    </div>
  );
}
