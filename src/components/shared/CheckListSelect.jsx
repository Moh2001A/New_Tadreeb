import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronDown } from "lucide-react";

const GAP = 6;
const EDGE = 8;

/**
 * A list box for several choices: it opens a list of checkboxes. The field stays one line: it names up to two
 * choices (one on phones), then says how many. `summary(count)`: that text, for two choices or more.
 * The list is drawn over the page, so a scrolling dialog does not cut it.
 */
export default function CheckListSelect({
  id,
  label,
  value,
  options,
  onChange,
  summary,
  placeholder,
  error,
  className = "",
}) {
  const triggerRef = useRef(null);
  const listRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState(null);

  const place = useCallback(() => {
    const rect = triggerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const height = listRef.current?.offsetHeight || 0;
    const below = rect.bottom + GAP;
    const above = rect.top - GAP - height;
    const top =
      below + height <= window.innerHeight - EDGE || above < EDGE
        ? Math.max(EDGE, Math.min(below, window.innerHeight - EDGE - height))
        : above;
    setPosition({ top, left: rect.left, width: rect.width });
  }, []);
  const close = useCallback((focusTrigger = true) => {
    setOpen(false);
    if (focusTrigger) triggerRef.current?.focus();
  }, []);

  useLayoutEffect(() => {
    if (open) place();
  }, [open, place]);

  useEffect(() => {
    if (!open) return undefined;
    listRef.current?.querySelector("input")?.focus({ preventScroll: true });
    const outside = (event) => {
      if (listRef.current?.contains(event.target) || triggerRef.current?.contains(event.target)) return;
      close(false);
    };
    const escape = (event) => {
      if (event.key !== "Escape") return;
      // Closes the list only, not the dialog around it.
      event.stopPropagation();
      close();
    };
    document.addEventListener("pointerdown", outside, true);
    window.addEventListener("keydown", escape, true);
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      document.removeEventListener("pointerdown", outside, true);
      window.removeEventListener("keydown", escape, true);
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [open, close, place]);

  const toggle = (option) =>
    onChange(options.filter((item) => (item === option ? !value.includes(item) : value.includes(item))));

  return (
    <>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-invalid={!!error}
        aria-label={`${label}: ${value.join("، ") || placeholder}`}
        onClick={() => setOpen((now) => !now)}
        className={`flex items-center justify-between gap-3 text-right ${className}`}
      >
        <span className={`min-w-0 truncate leading-6 ${value.length ? "" : "text-slate-500"}`}>
          {value.length === 2 ? (
            <>
              <span className="max-sm:hidden">{value.join("، ")}</span>
              <span className="sm:hidden">{summary(2)}</span>
            </>
          ) : value.length > 2 ? (
            summary(value.length)
          ) : (
            value[0] || placeholder
          )}
        </span>
        <ChevronDown
          size={16}
          aria-hidden="true"
          className={`ml-1 shrink-0 text-[#64748B] transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>
      {open &&
        createPortal(
          <div
            ref={listRef}
            dir="rtl"
            role="dialog"
            aria-label={label}
            style={{ ...position, visibility: position ? "visible" : "hidden" }}
            className="fixed z-[300] flex max-h-[calc(100dvh-16px)] flex-col rounded-lg border border-[#DCE3EC] bg-white p-1.5 shadow-[0_10px_30px_rgba(15,23,42,.18)]"
          >
            <div className="min-h-0 flex-1 overflow-y-auto">
              {options.map((option) => {
                const checked = value.includes(option);
                return (
                  <label
                    key={option}
                    className={`flex min-h-10 cursor-pointer items-center gap-2.5 rounded-md px-2.5 text-[13px] transition ${
                      checked ? "font-semibold text-[#103B9B]" : "text-[#172033]"
                    } hover:bg-[#F1F5FC]`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggle(option)}
                      className="h-4 w-4 shrink-0 accent-[#103B9B]"
                    />
                    {option}
                  </label>
                );
              })}
            </div>
            <button
              type="button"
              onClick={() => close()}
              className="mt-1 h-10 shrink-0 rounded-md bg-[#EEF3FF] text-[13px] font-semibold text-[#103B9B] transition hover:bg-[#DFE8FC]"
            >
              تم
            </button>
          </div>,
          document.body,
        )}
    </>
  );
}
