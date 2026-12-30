import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Clock3 } from "lucide-react";

const ROW = 44; // height of one row of a wheel
const VISIBLE = 5; // rows shown; the middle one is the chosen value
const pad = (n) => String(n).padStart(2, "0");
const HOURS = Array.from({ length: 12 }, (_, i) => i + 1);
const MINUTES = Array.from({ length: 60 }, (_, i) => i);
const PERIODS = ["ص", "م"];

/** "14:05" or "02:05 م" → { hour: 2, minute: 5, pm: true }; null when it is not a time. */
function parseTime(value) {
  const text = String(value || "").trim();
  const match = /^(\d{1,2}):(\d{2})\s*([صم])?/.exec(text);
  if (!match) return null;
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  if (minute > 59 || hour > 23 || (match[3] && (hour < 1 || hour > 12))) return null;
  if (match[3]) return { hour, minute, pm: match[3] === "م" };
  return { hour: hour % 12 || 12, minute, pm: hour >= 12 };
}
/** format "24h": "14:05" (like <input type="time">); "label": "02:05 م". */
function formatTime({ hour, minute, pm }, format) {
  return format === "label"
    ? `${pad(hour)}:${pad(minute)} ${pm ? "م" : "ص"}`
    : `${pad((hour % 12) + (pm ? 12 : 0))}:${pad(minute)}`;
}

/** One scrolling column; the row in the middle band is the chosen one. */
function Wheel({ label, items, index, onChange, render }) {
  const ref = useRef(null);
  const timer = useRef(0);
  const [live, setLive] = useState(index);

  // Jump to the chosen row on opening; later changes scroll smoothly below.
  const first = useRef(index);
  useLayoutEffect(() => {
    ref.current.scrollTop = first.current * ROW;
  }, []);

  useEffect(() => {
    setLive(index);
    const box = ref.current;
    if (Math.round(box.scrollTop / ROW) !== index) box.scrollTo({ top: index * ROW, behavior: "smooth" });
  }, [index]);

  useEffect(() => () => clearTimeout(timer.current), []);

  const onScroll = () => {
    const at = Math.min(items.length - 1, Math.max(0, Math.round(ref.current.scrollTop / ROW)));
    setLive(at);
    clearTimeout(timer.current);
    // Choose once the wheel stops.
    timer.current = setTimeout(() => {
      if (at !== index) onChange(at);
    }, 120);
  };
  const onKey = (event) => {
    const move = { ArrowUp: -1, ArrowDown: 1, PageUp: -5, PageDown: 5 }[event.key];
    if (move === undefined && !["Home", "End"].includes(event.key)) return;
    event.preventDefault();
    const next =
      event.key === "Home"
        ? 0
        : event.key === "End"
          ? items.length - 1
          : Math.min(items.length - 1, Math.max(0, live + move));
    onChange(next);
  };

  return (
    <div
      ref={ref}
      role="spinbutton"
      tabIndex={0}
      aria-label={label}
      aria-valuenow={live}
      aria-valuetext={String(render(items[live]))}
      onScroll={onScroll}
      onKeyDown={onKey}
      style={{ height: ROW * VISIBLE, paddingBlock: ROW * ((VISIBLE - 1) / 2) }}
      className="relative z-[1] min-w-0 flex-1 snap-y snap-mandatory overflow-y-auto overscroll-contain rounded-xl outline-none [scrollbar-width:none] focus-visible:bg-[#103B9B]/[0.04] [&::-webkit-scrollbar]:hidden"
    >
      {items.map((item, i) => {
        const away = Math.abs(i - live);
        return (
          <div
            key={item}
            onClick={() => onChange(i)}
            style={{ height: ROW }}
            className={`flex cursor-pointer snap-center items-center justify-center transition-[color,font-size] ${
              away === 0
                ? "text-[22px] font-bold text-[#103B9B]"
                : away === 1
                  ? "text-[17px] font-semibold text-[#475569]"
                  : "text-[15px] text-[#A3AEBE]"
            }`}
          >
            {render(item)}
          </div>
        );
      })}
    </div>
  );
}

function WheelDialog({ label, value, initial, format, onSet, onClear, onClose }) {
  const [time, setTime] = useState(() => parseTime(value) || parseTime(initial));
  const panelRef = useRef(null);

  useEffect(() => {
    panelRef.current.querySelector('[role="spinbutton"]')?.focus({ preventScroll: true });
    const onKey = (event) => {
      if (event.key === "Escape") {
        // Close the picker only, not the form behind it.
        event.stopPropagation();
        onClose();
      } else if (event.key === "Enter" && panelRef.current.contains(document.activeElement)) {
        if (document.activeElement.tagName === "BUTTON") return;
        event.preventDefault();
        event.stopPropagation();
        onSet(formatTime(time, format));
      } else if (event.key === "Tab") {
        const items = [...panelRef.current.querySelectorAll('button, [tabindex="0"]')];
        const edge = event.shiftKey ? items[0] : items[items.length - 1];
        event.stopPropagation();
        if (!panelRef.current.contains(document.activeElement) || document.activeElement === edge) {
          event.preventDefault();
          (event.shiftKey ? items[items.length - 1] : items[0]).focus();
        }
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [onClose, onSet, time, format]);

  const action =
    "rounded-lg px-4 py-2 text-[13px] font-bold outline-none transition focus-visible:ring-2 focus-visible:ring-[#103B9B]/40";

  return createPortal(
    <div
      className="fixed inset-0 z-[350] flex items-end justify-center bg-[#07152F]/60 font-['Cairo'] sm:items-center sm:p-4"
      onClick={(event) => {
        event.stopPropagation();
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        ref={panelRef}
        dir="rtl"
        role="dialog"
        aria-modal="true"
        aria-label={label}
        className="max-h-full w-full overflow-y-auto rounded-t-3xl bg-white shadow-2xl sm:max-w-[360px] sm:rounded-3xl"
      >
        <header className="bg-[#103B9B] px-5 py-4 text-center text-white">
          <p className="m-0 text-[12px] text-white/70">{label}</p>
          <p className="m-0 mt-1 text-[30px] font-bold leading-tight">
            <span dir="ltr">
              {pad(time.hour)}:{pad(time.minute)}
            </span>{" "}
            <span className="text-[18px] font-semibold">{time.pm ? "مساءً" : "صباحاً"}</span>
          </p>
        </header>

        <div className="relative px-5 py-4">
          <div className="pointer-events-none absolute inset-x-5 top-1/2 h-[44px] -translate-y-1/2 rounded-xl border border-[#C9D7F2] bg-[#EEF3FF]" />
          <div className="pointer-events-none absolute inset-x-5 top-4 z-[2] h-12 bg-gradient-to-b from-white to-transparent" />
          <div className="pointer-events-none absolute inset-x-5 bottom-4 z-[2] h-12 bg-gradient-to-t from-white to-transparent" />
          {/* Laid out like "08:00 ص" reads in Arabic: ص/م on the left. */}
          <div dir="ltr" className="relative flex items-center gap-1">
            <Wheel
              label="صباحاً أو مساءً"
              items={PERIODS}
              index={time.pm ? 1 : 0}
              onChange={(i) => setTime((current) => ({ ...current, pm: i === 1 }))}
              render={(period) => period}
            />
            <Wheel
              label="الساعة"
              items={HOURS}
              index={time.hour - 1}
              onChange={(i) => setTime((current) => ({ ...current, hour: HOURS[i] }))}
              render={(hour) => pad(hour)}
            />
            <span className="relative z-[1] pb-1 text-[22px] font-bold text-[#103B9B]">:</span>
            <Wheel
              label="الدقائق"
              items={MINUTES}
              index={time.minute}
              onChange={(i) => setTime((current) => ({ ...current, minute: i }))}
              render={(minute) => pad(minute)}
            />
          </div>
        </div>

        <footer className="border-t border-slate-100 px-4 py-3">
          <div className="btn-row !w-full">
            <button type="button" onClick={onClear} className={`${action} ml-auto text-[#64748B] hover:bg-slate-100`}>
              محو
            </button>
            <button
              type="button"
              onClick={onClose}
              className={`${action} border border-[#103B9B] text-[#103B9B] hover:bg-[#EAF0FC]`}
            >
              إلغاء
            </button>
            <button
              type="button"
              onClick={() => onSet(formatTime(time, format))}
              className={`${action} bg-[#103B9B] text-white hover:bg-[#0A2C78]`}
            >
              تعيين
            </button>
          </div>
        </footer>
      </section>
    </div>,
    document.body,
  );
}

/**
 * A time field that opens scrolling wheels (hour, minute, ص/م) in the portal's colours.
 * format "24h" keeps value as "HH:MM" (like <input type="time">); "label" keeps it as "HH:MM ص".
 * `initial` is where the wheels start while the field is empty.
 */
export default function TimeWheelPicker({
  id,
  value,
  onChange,
  label = "اختيار الوقت",
  placeholder = "اختر الوقت",
  initial = "08:00",
  format = "24h",
  error,
  className = "",
}) {
  const triggerRef = useRef(null);
  const [open, setOpen] = useState(false);
  const selected = parseTime(value);
  const close = () => {
    setOpen(false);
    triggerRef.current?.focus();
  };
  const save = (next) => {
    onChange(next);
    close();
  };

  return (
    <>
      <button
        id={id}
        ref={triggerRef}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-invalid={!!error}
        onClick={() => setOpen(true)}
        className={`flex min-h-[44px] w-full items-center gap-2.5 rounded-lg border bg-white px-3 py-2 text-right text-[13px] outline-none transition focus-visible:ring-2 focus-visible:ring-[#103B9B]/15 ${error ? "border-red-400" : "border-[#E0E7F2] hover:border-[#9FB4E0]"} ${className}`}
      >
        <span
          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${value ? "bg-[#EAF0FC] text-[#103B9B]" : "bg-slate-50 text-[#94A3B8]"}`}
        >
          <Clock3 size={16} />
        </span>
        <span className={value ? "font-semibold text-[#172338]" : "font-normal text-[#94A3B8]"}>
          {selected
            ? `${selected.hour}:${pad(selected.minute)} ${selected.pm ? "مساءً" : "صباحاً"}`
            : value || placeholder}
        </span>
      </button>
      {open && (
        <WheelDialog
          label={label}
          value={value}
          initial={initial}
          format={format}
          onSet={save}
          onClear={() => save("")}
          onClose={close}
        />
      )}
    </>
  );
}
