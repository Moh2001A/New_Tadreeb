import { SlidersHorizontal } from "lucide-react";

/**
 * The "تصفية" button used next to a search box in every portal (the student opportunities style).
 * It stretches to the height of the search box beside it, and is tinted while its panel is open.
 */
export default function FilterButton({ open = false, onClick, label = "تصفية" }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-expanded={open}
      className={`flex min-h-[38px] shrink-0 items-center justify-center gap-2 self-stretch rounded-lg border border-[#103B9B] px-4 text-[12px] font-semibold text-[#103B9B] transition ${
        open ? "bg-[#EEF3FF]" : "bg-white hover:bg-[#F4F7FF]"
      }`}
    >
      <SlidersHorizontal size={16} aria-hidden="true" />
      {label}
    </button>
  );
}
