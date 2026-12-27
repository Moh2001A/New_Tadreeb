import { Eye, Trash2 } from "lucide-react";

// The buttons of a row in the administration's tables: the same height and shape in every table.
const base =
  "inline-flex h-9 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border bg-white px-3.5 text-[13px] font-semibold transition";

export function ViewButton({ onClick }) {
  return (
    <button type="button" className={`${base} border-[#103B9B] text-[#103B9B] hover:bg-[#EEF4FF]`} onClick={onClick}>
      <Eye size={15} aria-hidden="true" /> عرض
    </button>
  );
}

/** `icon`: the square button of the phone rows. */
export function DeleteButton({ onClick, name, label = "حذف", icon = false }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`${label} ${name}`}
      className={
        icon
          ? "flex h-11 w-11 items-center justify-center rounded-lg border border-[#FECACA] bg-white text-[#B91C1C] transition hover:bg-[#FEF2F2]"
          : `${base} border-[#FECACA] text-[#B91C1C] hover:bg-[#FEF2F2]`
      }
    >
      <Trash2 size={icon ? 18 : 15} aria-hidden="true" />
      {!icon && ` ${label}`}
    </button>
  );
}
