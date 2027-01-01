import { X } from "lucide-react";

/**
 * The top of every dialog: an optional round icon, the title level with its middle, and the close button.
 * What the dialog says goes under it, from the same right edge as the icon.
 * Dialogs share one set of sizes: 24px around the content (20px on phones), 16px between a title and its
 * text, 24px above the buttons. The size of the buttons is set in index.css.
 */
export default function DialogHeading({
  icon: Icon,
  tone = "bg-[#EAF0FC] text-[#103B9B]",
  title,
  subtitle,
  id,
  onClose,
  closeDisabled = false,
}) {
  return (
    <div className="flex items-center gap-3 text-right">
      {Icon && (
        <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${tone}`}>
          <Icon size={22} aria-hidden="true" />
        </span>
      )}
      <div className="min-w-0 flex-1 [overflow-wrap:anywhere]">
        <h2 id={id} className="m-0 text-[18px] font-bold leading-7 text-[#172033]">
          {title}
        </h2>
        {subtitle && <div className="mt-0.5 text-[12px] leading-5 text-[#64748B]">{subtitle}</div>}
      </div>
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          disabled={closeDisabled}
          aria-label="إغلاق"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#F1F4F8] text-[#64748B] transition hover:bg-[#E2E8F0] disabled:opacity-50"
        >
          <X size={18} />
        </button>
      )}
    </div>
  );
}
