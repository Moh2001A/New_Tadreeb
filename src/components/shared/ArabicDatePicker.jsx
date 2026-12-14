import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { CalendarDays, ChevronLeft, ChevronRight, X } from "lucide-react";

export const ARABIC_MONTHS = [
  "يناير",
  "فبراير",
  "مارس",
  "أبريل",
  "مايو",
  "يونيو",
  "يوليو",
  "أغسطس",
  "سبتمبر",
  "أكتوبر",
  "نوفمبر",
  "ديسمبر",
];
// The week starts on Saturday, as in the college calendar.
const WEEK_DAYS = ["سبت", "أحد", "إثنين", "ثلاثاء", "أربعاء", "خميس", "جمعة"];
const FULL_DAYS = ["الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
const POPOVER_WIDTH = 312;

const pad = (n) => String(n).padStart(2, "0");
const toKey = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
function parseKey(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value || ""));
  if (!match) return null;
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return Number.isNaN(date.getTime()) ? null : date;
}

/** "الثلاثاء، 15 ديسمبر 2026" */
export function formatArabicDate(value, { weekday = true } = {}) {
  const date = parseKey(value);
  if (!date) return "";
  const text = `${date.getDate()} ${ARABIC_MONTHS[date.getMonth()]} ${date.getFullYear()}`;
  return weekday ? `${FULL_DAYS[date.getDay()]}، ${text}` : text;
}

function buildMonth(year, month) {
  const first = new Date(year, month, 1);
  const lead = (first.getDay() + 1) % 7; // Saturday = column 0
  const days = [];
  for (let i = 0; i < 42; i += 1) days.push(new Date(year, month, 1 - lead + i));
  // Drop a trailing week that belongs entirely to the next month.
  return days.slice(35).every((day) => day.getMonth() !== month) ? days.slice(0, 35) : days;
}

/**
 * A styled Arabic date field. value/min/max are "YYYY-MM-DD" strings (same as <input type="date">).
 */
export default function ArabicDatePicker({
  id,
  value,
  onChange,
  min,
  max,
  placeholder = "اختر التاريخ",
  error,
  disabled = false,
  clearable = true,
}) {
  const triggerRef = useRef(null);
  const popoverRef = useRef(null);
  const selected = parseKey(value);
  const minDate = parseKey(min);
  const maxDate = parseKey(max);
  const [open, setOpen] = useState(false);
  const [view, setView] = useState("days");
  const [cursor, setCursor] = useState(() => selected || new Date());
  const [position, setPosition] = useState(null);

  const outOfRange = useCallback(
    (date) => (minDate && toKey(date) < toKey(minDate)) || (maxDate && toKey(date) > toKey(maxDate)),
    [minDate, maxDate],
  );

  const place = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();
    const height = popoverRef.current?.offsetHeight || 380;
    const width = Math.min(POPOVER_WIDTH, window.innerWidth - 16);
    const left = Math.min(Math.max(8, rect.right - width), window.innerWidth - width - 8);
    const below = rect.bottom + 6;
    const fitsBelow = below + height <= window.innerHeight - 8;
    const top =
      fitsBelow || rect.top - height - 6 < 8
        ? Math.min(below, Math.max(8, window.innerHeight - height - 8))
        : rect.top - height - 6;
    setPosition({ top, left, width });
  }, []);

  const openPicker = () => {
    if (disabled) return;
    const start = selected || (minDate && outOfRange(new Date()) ? minDate : new Date());
    setCursor(start);
    setView("days");
    setOpen(true);
  };
  const close = useCallback((focusTrigger = true) => {
    setOpen(false);
    if (focusTrigger) triggerRef.current?.focus();
  }, []);

  useLayoutEffect(() => {
    if (open) place();
  }, [open, view, cursor, place]);

  useEffect(() => {
    if (!open) return undefined;
    const outside = (event) => {
      if (popoverRef.current?.contains(event.target) || triggerRef.current?.contains(event.target)) return;
      close(false);
    };
    const escape = (event) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        close();
      }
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

  useEffect(() => {
    if (open && view === "days")
      popoverRef.current?.querySelector('[data-cursor="true"]')?.focus({ preventScroll: true });
  }, [open, view, cursor]);

  const choose = (date) => {
    if (outOfRange(date)) return;
    onChange(toKey(date));
    close();
  };
  const shiftMonth = (delta) => setCursor((current) => new Date(current.getFullYear(), current.getMonth() + delta, 1));
  const onGridKey = (event) => {
    // RTL: the left arrow moves forward in time.
    const moves = { ArrowLeft: 1, ArrowRight: -1, ArrowDown: 7, ArrowUp: -7 };
    if (moves[event.key]) {
      event.preventDefault();
      setCursor((current) => new Date(current.getFullYear(), current.getMonth(), current.getDate() + moves[event.key]));
    } else if (event.key === "PageDown" || event.key === "PageUp") {
      event.preventDefault();
      setCursor(
        (current) =>
          new Date(
            current.getFullYear(),
            current.getMonth() + (event.key === "PageDown" ? 1 : -1),
            Math.min(current.getDate(), 28),
          ),
      );
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      choose(cursor);
    }
  };

  const today = new Date();
  const days = buildMonth(cursor.getFullYear(), cursor.getMonth());

  return (
    <>
      <div className="relative">
        <button
          id={id}
          ref={triggerRef}
          type="button"
          disabled={disabled}
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-invalid={!!error}
          onClick={() => (open ? close(false) : openPicker())}
          className={[
            "flex min-h-[44px] w-full items-center gap-2.5 rounded-[8px] border bg-white py-2 pl-9 pr-3 text-right text-[13px] outline-none transition",
            "focus-visible:ring-2 focus-visible:ring-[#103B9B]/15 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:opacity-70",
            error
              ? "border-red-400"
              : open
                ? "border-[#103B9B] ring-2 ring-[#103B9B]/10"
                : "border-[#E0E7F2] hover:border-[#9FB4E0]",
          ].join(" ")}
        >
          <span
            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md ${selected ? "bg-[#EAF0FC] text-[#103B9B]" : "bg-slate-50 text-[#94A3B8]"}`}
          >
            <CalendarDays size={16} />
          </span>
          <span className={`min-w-0 flex-1 truncate ${selected ? "font-semibold text-[#172338]" : "text-[#94A3B8]"}`}>
            {selected ? formatArabicDate(value) : placeholder}
          </span>
        </button>
        {clearable && selected && !disabled && (
          <button
            type="button"
            aria-label="مسح التاريخ"
            onClick={() => onChange("")}
            className="absolute left-2 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full text-[#94A3B8] transition hover:bg-slate-100 hover:text-[#334155]"
          >
            <X size={14} />
          </button>
        )}
      </div>

      {open &&
        createPortal(
          <div
            ref={popoverRef}
            dir="rtl"
            role="dialog"
            aria-label="اختيار التاريخ"
            style={
              position
                ? { top: position.top, left: position.left, width: position.width }
                : { visibility: "hidden", top: 0, left: 0 }
            }
            className="fixed z-[350] overflow-hidden rounded-2xl border border-[#E0E7F2] bg-white font-['Cairo'] shadow-[0_18px_45px_rgba(15,23,42,0.18)]"
          >
            <div className="bg-gradient-to-l from-[#103B9B] to-[#1E4FBF] px-4 pb-3 pt-3.5 text-white">
              <p className="m-0 text-[11px] text-white/70">{selected ? "التاريخ المحدد" : "لم يُحدد تاريخ بعد"}</p>
              <p className="m-0 mt-0.5 text-[15px] font-bold">{selected ? formatArabicDate(value) : placeholder}</p>
            </div>

            <div className="flex items-center justify-between px-3 pt-3">
              <button
                type="button"
                aria-label={view === "days" ? "الشهر السابق" : "السنة السابقة"}
                onClick={() => (view === "days" ? shiftMonth(-1) : shiftMonth(-12))}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-[#334155] transition hover:bg-[#EAF0FC] hover:text-[#103B9B]"
              >
                <ChevronRight size={18} />
              </button>
              <button
                type="button"
                onClick={() => setView(view === "days" ? "months" : "days")}
                className="rounded-lg px-3 py-1 text-[14px] font-bold text-[#092B78] transition hover:bg-[#EAF0FC]"
              >
                {view === "days" ? `${ARABIC_MONTHS[cursor.getMonth()]} ${cursor.getFullYear()}` : cursor.getFullYear()}
              </button>
              <button
                type="button"
                aria-label={view === "days" ? "الشهر التالي" : "السنة التالية"}
                onClick={() => (view === "days" ? shiftMonth(1) : shiftMonth(12))}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-[#334155] transition hover:bg-[#EAF0FC] hover:text-[#103B9B]"
              >
                <ChevronLeft size={18} />
              </button>
            </div>

            {view === "days" ? (
              <div className="px-3 pb-2 pt-2" role="grid" onKeyDown={onGridKey}>
                <div className="grid grid-cols-7 gap-1" role="row">
                  {WEEK_DAYS.map((day) => (
                    <span
                      key={day}
                      role="columnheader"
                      className={`py-1 text-center text-[10px] font-bold ${day === "جمعة" ? "text-[#C2410C]" : "text-[#64748B]"}`}
                    >
                      {day}
                    </span>
                  ))}
                </div>
                <div className="mt-1 grid grid-cols-7 gap-1">
                  {days.map((day) => {
                    const key = toKey(day);
                    const inMonth = day.getMonth() === cursor.getMonth();
                    const isSelected = selected && key === toKey(selected);
                    const isToday = key === toKey(today);
                    const isCursor = key === toKey(cursor);
                    const blocked = outOfRange(day);
                    return (
                      <button
                        key={key}
                        type="button"
                        role="gridcell"
                        tabIndex={isCursor ? 0 : -1}
                        data-cursor={isCursor}
                        aria-selected={!!isSelected}
                        aria-label={formatArabicDate(key)}
                        disabled={blocked}
                        onClick={() => choose(day)}
                        className={[
                          "relative flex h-9 items-center justify-center rounded-lg text-[12px] outline-none transition",
                          "focus-visible:ring-2 focus-visible:ring-[#103B9B]/40",
                          isSelected
                            ? "bg-[#103B9B] font-bold text-white shadow-[0_4px_10px_rgba(16,59,155,0.3)]"
                            : blocked
                              ? "cursor-not-allowed text-[#CBD5E1] line-through decoration-[#E2E8F0]"
                              : inMonth
                                ? "font-semibold text-[#1E293B] hover:bg-[#EAF0FC] hover:text-[#103B9B]"
                                : "text-[#B6C0CE] hover:bg-slate-50",
                          isToday && !isSelected ? "ring-1 ring-inset ring-[#103B9B]/50 text-[#103B9B]" : "",
                        ].join(" ")}
                      >
                        {day.getDate()}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-2 px-3 pb-3 pt-3">
                {ARABIC_MONTHS.map((month, index) => {
                  const active = index === cursor.getMonth();
                  return (
                    <button
                      key={month}
                      type="button"
                      onClick={() => {
                        setCursor(new Date(cursor.getFullYear(), index, 1));
                        setView("days");
                      }}
                      className={`h-11 rounded-lg text-[12px] font-semibold transition ${active ? "bg-[#103B9B] text-white" : "bg-[#F8FAFC] text-[#334155] hover:bg-[#EAF0FC] hover:text-[#103B9B]"}`}
                    >
                      {month}
                    </button>
                  );
                })}
              </div>
            )}

            <div className="flex items-center justify-between border-t border-slate-100 px-3 py-2.5">
              <button
                type="button"
                disabled={outOfRange(today)}
                onClick={() => choose(today)}
                className="rounded-lg px-3 py-1.5 text-[12px] font-bold text-[#103B9B] transition hover:bg-[#EAF0FC] disabled:opacity-40"
              >
                اليوم
              </button>
              {clearable && (
                <button
                  type="button"
                  onClick={() => {
                    onChange("");
                    close();
                  }}
                  className="rounded-lg px-3 py-1.5 text-[12px] font-semibold text-[#64748B] transition hover:bg-slate-100"
                >
                  مسح
                </button>
              )}
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
