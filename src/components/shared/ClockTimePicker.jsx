import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Clock3, Keyboard } from "lucide-react";

const pad = (n) => String(n).padStart(2, "0");
const HOURS = [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
const MINUTES = HOURS.map((_, index) => index * 5);

/** "14:05" → { hour: 2, minute: 5, pm: true } */
function parseTime(value) {
  const match = /^(\d{1,2}):(\d{2})/.exec(String(value || ""));
  if (!match) return null;
  const hour = Number(match[1]);
  return { hour: hour % 12 || 12, minute: Number(match[2]), pm: hour >= 12 };
}
const toValue = ({ hour, minute, pm }) => `${pad((hour % 12) + (pm ? 12 : 0))}:${pad(minute)}`;

/** Position on the dial (percent) of a step out of 60, at a distance from the centre. */
function pointAt(step, radius) {
  const angle = (step / 60) * 2 * Math.PI;
  return { left: `${50 + radius * Math.sin(angle)}%`, top: `${50 - radius * Math.cos(angle)}%` };
}

function ClockDialog({ label, value, initial, onSet, onClear, onClose }) {
  const [time, setTime] = useState(() => parseTime(value) || parseTime(initial));
  const [part, setPart] = useState("hour");
  const [typing, setTyping] = useState(false);
  const [typed, setTyped] = useState({ hour: "", minute: "" });
  const [error, setError] = useState("");
  const panelRef = useRef(null);
  const dialRef = useRef(null);
  const dragging = useRef(false);
  const onHour = part === "hour";

  useEffect(() => {
    dialRef.current?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    const onKey = (event) => {
      if (event.key === "Escape") {
        // Close the clock only, not the form behind it.
        event.stopPropagation();
        onClose();
      } else if (event.key === "Tab") {
        const items = [...panelRef.current.querySelectorAll('button, input, [tabindex="0"]')];
        const edge = event.shiftKey ? items[0] : items[items.length - 1];
        const outside = !panelRef.current.contains(document.activeElement);
        event.stopPropagation();
        if (outside || document.activeElement === edge) {
          event.preventDefault();
          (event.shiftKey ? items[items.length - 1] : items[0]).focus();
        }
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [onClose]);

  const pick = (event) => {
    const box = dialRef.current.getBoundingClientRect();
    const x = event.clientX - box.left - box.width / 2;
    const y = event.clientY - box.top - box.height / 2;
    const turn = (Math.atan2(x, -y) / (2 * Math.PI) + 1) % 1;
    setTime((current) =>
      onHour
        ? { ...current, hour: Math.round(turn * 12) % 12 || 12 }
        : { ...current, minute: Math.round(turn * 60) % 60 },
    );
  };
  const onDialKey = (event) => {
    const step = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[event.key];
    if (step) {
      event.preventDefault();
      setTime((current) =>
        onHour
          ? { ...current, hour: (current.hour + step + 12) % 12 || 12 }
          : { ...current, minute: (current.minute + step + 60) % 60 },
      );
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      if (onHour) setPart("minute");
      else onSet(toValue(time));
    }
  };

  const startTyping = () => {
    setTyped({ hour: String(time.hour), minute: pad(time.minute) });
    setError("");
    setTyping(true);
  };
  /** The typed time, or null (with a message) when it is not a valid one. */
  const readTyped = () => {
    const hour = Number(typed.hour);
    const minute = Number(typed.minute);
    if (typed.hour === "" || hour < 1 || hour > 12 || typed.minute === "" || minute > 59) {
      setError("اكتب الساعة من 1 إلى 12 والدقائق من 0 إلى 59.");
      return null;
    }
    return { ...time, hour, minute };
  };
  const stopTyping = () => {
    const next = readTyped();
    if (!next) return;
    setTime(next);
    setTyping(false);
  };
  const confirm = () => {
    const next = typing ? readTyped() : time;
    if (next) onSet(toValue(next));
  };

  const step = onHour ? (time.hour % 12) * 5 : time.minute;
  const hand = pointAt(step, 39);
  // The hand covers a number up to two minutes away from it.
  const underHand = (at) => Math.min(Math.abs(step - at), 60 - Math.abs(step - at)) <= 2;
  const digits = (active) =>
    `rounded-lg px-1.5 leading-none outline-none transition focus-visible:ring-2 focus-visible:ring-white/60 ${active ? "text-white" : "text-white/55 hover:text-white/80"}`;
  const action =
    "rounded-lg px-3 py-2 text-[13px] font-bold text-[#103B9B] outline-none transition hover:bg-[#EAF0FC] focus-visible:ring-2 focus-visible:ring-[#103B9B]/40";

  return createPortal(
    <div
      className="fixed inset-0 z-[350] flex items-center justify-center bg-[#07152F]/60 p-4 font-['Cairo']"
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
        className="max-h-full w-full max-w-[340px] overflow-y-auto rounded-3xl bg-white shadow-2xl"
      >
        <header className="flex items-center justify-center gap-5 bg-[#103B9B] px-5 py-5 text-white">
          <div dir="ltr" className="flex items-center text-[52px] font-semibold">
            <button
              type="button"
              aria-label={`الساعة ${time.hour}`}
              aria-pressed={onHour}
              onClick={() => setPart("hour")}
              className={digits(onHour)}
            >
              {pad(time.hour)}
            </button>
            <span className="leading-none text-white/70">:</span>
            <button
              type="button"
              aria-label={`الدقيقة ${time.minute}`}
              aria-pressed={!onHour}
              onClick={() => setPart("minute")}
              className={digits(!onHour)}
            >
              {pad(time.minute)}
            </button>
          </div>
          <div className="flex flex-col gap-1">
            {[
              [false, "ص", "صباحاً"],
              [true, "م", "مساءً"],
            ].map(([pm, short, name]) => (
              <button
                key={short}
                type="button"
                aria-label={name}
                aria-pressed={time.pm === pm}
                onClick={() => setTime((current) => ({ ...current, pm }))}
                className={`flex h-8 w-10 items-center justify-center rounded-lg text-[16px] font-bold outline-none transition focus-visible:ring-2 focus-visible:ring-white/60 ${time.pm === pm ? "bg-white text-[#103B9B]" : "text-white/70 hover:bg-white/10"}`}
              >
                {short}
              </button>
            ))}
          </div>
        </header>

        {typing ? (
          <div className="px-6 py-8">
            <div dir="ltr" className="flex items-end justify-center gap-3">
              {[
                ["hour", "الساعة"],
                ["minute", "الدقائق"],
              ].map(([key, name]) => (
                <label key={key} className="text-center text-[12px] text-[#64748B]">
                  <input
                    autoFocus={key === part}
                    inputMode="numeric"
                    maxLength={2}
                    value={typed[key]}
                    onFocus={(event) => {
                      setPart(key);
                      event.target.select();
                    }}
                    onChange={(event) => {
                      setError("");
                      // Phones with an Arabic keyboard type ٠-٩.
                      const text = event.target.value
                        .replace(/[٠-٩]/g, (digit) => "٠١٢٣٤٥٦٧٨٩".indexOf(digit))
                        .replace(/\D/g, "");
                      setTyped((current) => ({ ...current, [key]: text }));
                    }}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") {
                        event.preventDefault();
                        confirm();
                      }
                    }}
                    className="mb-1 block h-16 w-20 rounded-xl border border-[#C9D7F2] bg-[#F8FAFC] text-center text-[28px] font-bold text-[#0A2C78] outline-none focus:border-[#103B9B] focus:ring-2 focus:ring-[#103B9B]/15"
                  />
                  {name}
                </label>
              ))}
            </div>
            {error && (
              <p role="alert" className="mt-4 text-center text-[12px] text-red-700">
                {error}
              </p>
            )}
          </div>
        ) : (
          <div className="px-6 pb-3 pt-6">
            <div
              ref={dialRef}
              role="slider"
              tabIndex={0}
              aria-label={onHour ? "الساعة" : "الدقائق"}
              aria-valuemin={onHour ? 1 : 0}
              aria-valuemax={onHour ? 12 : 59}
              aria-valuenow={onHour ? time.hour : time.minute}
              onKeyDown={onDialKey}
              onPointerDown={(event) => {
                dragging.current = true;
                event.currentTarget.setPointerCapture?.(event.pointerId);
                pick(event);
              }}
              onPointerMove={(event) => dragging.current && pick(event)}
              onPointerUp={() => {
                if (!dragging.current) return;
                dragging.current = false;
                // After the hour comes the minute.
                if (onHour) setPart("minute");
              }}
              onPointerCancel={() => (dragging.current = false)}
              className="relative mx-auto aspect-square w-full max-w-[256px] cursor-pointer touch-none select-none rounded-full bg-[#EEF3FF] outline-none focus-visible:ring-2 focus-visible:ring-[#103B9B]/30"
            >
              <span
                className="absolute bottom-1/2 left-1/2 h-[39%] w-[2px] origin-bottom bg-[#103B9B]"
                style={{ transform: `translateX(-50%) rotate(${step * 6}deg)` }}
              />
              <span className="absolute left-1/2 top-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#103B9B]" />
              <span
                className="absolute flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-[#103B9B]"
                style={hand}
              >
                {step % 5 !== 0 && <span className="h-1.5 w-1.5 rounded-full bg-white" />}
              </span>
              {(onHour ? HOURS : MINUTES).map((number, index) => (
                <span
                  key={number}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 text-[14px] font-semibold ${underHand(index * 5) ? "text-white" : "text-[#172033]"}`}
                  style={pointAt(index * 5, 39)}
                >
                  {onHour ? number : pad(number)}
                </span>
              ))}
            </div>
          </div>
        )}

        <footer className="flex items-center gap-1 px-4 pb-4 pt-1">
          <button
            type="button"
            aria-label={typing ? "الاختيار من الساعة" : "كتابة الوقت"}
            onClick={typing ? stopTyping : startTyping}
            className="ml-auto flex h-10 w-10 items-center justify-center rounded-lg text-[#103B9B] outline-none transition hover:bg-[#EAF0FC] focus-visible:ring-2 focus-visible:ring-[#103B9B]/40"
          >
            {typing ? <Clock3 size={20} /> : <Keyboard size={22} />}
          </button>
          <button type="button" onClick={onClear} className={action}>
            محو
          </button>
          <button type="button" onClick={onClose} className={action}>
            إلغاء
          </button>
          <button type="button" onClick={confirm} className={action}>
            تعيين
          </button>
        </footer>
      </section>
    </div>,
    document.body,
  );
}

/**
 * A time field that opens a clock dial in the portal's colours. value is "HH:MM" (same as <input type="time">);
 * `initial` is where the clock starts while the field is empty.
 */
export default function ClockTimePicker({
  id,
  value,
  onChange,
  label = "اختيار الوقت",
  placeholder = "اختر الوقت",
  initial = "08:00",
  error,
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
        className={`flex min-h-[44px] w-full items-center gap-2.5 rounded-lg border bg-white px-3 py-2 text-right text-[13px] outline-none transition focus-visible:ring-2 focus-visible:ring-[#103B9B]/15 ${error ? "border-red-400" : "border-[#E0E7F2] hover:border-[#9FB4E0]"}`}
      >
        <span
          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${selected ? "bg-[#EAF0FC] text-[#103B9B]" : "bg-slate-50 text-[#94A3B8]"}`}
        >
          <Clock3 size={16} />
        </span>
        <span className={selected ? "font-semibold text-[#172338]" : "text-[#94A3B8]"}>
          {selected ? `${selected.hour}:${pad(selected.minute)} ${selected.pm ? "مساءً" : "صباحاً"}` : placeholder}
        </span>
      </button>
      {open && (
        <ClockDialog
          label={label}
          value={value}
          initial={initial}
          onSet={save}
          onClear={() => save("")}
          onClose={close}
        />
      )}
    </>
  );
}
