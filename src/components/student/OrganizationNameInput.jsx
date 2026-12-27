import { useId, useState } from "react";
import { Building2 } from "lucide-react";
import { goesByName, nameKey, similarity, startsToMatch } from "../../services/organizationMatching";

const MOST = 6;

/**
 * The organization's name in a proposal. While the student types, the organizations the portal already knows
 * are offered, so the same organization is not written in several ways. Any other name can still be written.
 * `organizations`: from knownOrganizations(). `onPick`: called with the chosen one.
 */
export default function OrganizationNameInput({ value, onChange, onPick, organizations, className }) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);

  const typed = nameKey(value);
  const known = organizations.find((item) => goesByName(item, value));
  const matches =
    typed.length < 2
      ? []
      : organizations
          .filter(
            (item) =>
              [item.name, ...(item.aliases || [])].some((name) => startsToMatch(value, name)) ||
              similarity({ name: value }, item),
          )
          .slice(0, MOST);
  const exact = known && nameKey(known.name) === typed;
  const showList = open && matches.length > 0 && !exact;
  const suggestion = !open && !exact && (known || matches.find((item) => similarity({ name: value }, item)));

  const pick = (item) => {
    onPick(item);
    setOpen(false);
    setActive(-1);
  };
  const onKeyDown = (event) => {
    if (!showList) return;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const step = event.key === "ArrowDown" ? 1 : -1;
      setActive((current) => (current + step + matches.length) % matches.length);
    } else if (event.key === "Enter" && matches[active]) {
      event.preventDefault();
      pick(matches[active]);
    } else if (event.key === "Escape") setOpen(false);
  };

  return (
    <div className="relative text-[12px] sm:col-span-2">
      <label htmlFor={id} className="block font-semibold text-[#172033]">
        اسم جهة التدريب *
      </label>
      <input
        id={id}
        required
        autoComplete="off"
        role="combobox"
        aria-expanded={showList}
        aria-controls={`${id}-list`}
        aria-autocomplete="list"
        aria-activedescendant={showList && active >= 0 ? `${id}-${active}` : undefined}
        value={value}
        onChange={(event) => {
          onChange(event.target.value);
          setOpen(true);
          setActive(-1);
        }}
        onBlur={() => setOpen(false)}
        onKeyDown={onKeyDown}
        placeholder="مثال: مستشفى الشفاء"
        className={className}
      />
      {showList && (
        <ul
          id={`${id}-list`}
          role="listbox"
          aria-label="جهات موجودة في البوابة"
          className="absolute inset-x-0 top-full z-20 m-0 mt-1 max-h-[260px] list-none overflow-y-auto rounded-lg border border-[#DCE3EC] bg-white p-1 shadow-[0_10px_30px_rgba(15,23,42,.14)]"
        >
          {matches.map((item, index) => (
            <li
              key={item.id}
              id={`${id}-${index}`}
              role="option"
              aria-selected={index === active}
              // The input keeps the focus, so its blur does not close the list before the click.
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => pick(item)}
              className={`flex cursor-pointer items-center gap-3 rounded-md px-3 py-2.5 hover:bg-[#F1F5FC] ${index === active ? "bg-[#F1F5FC]" : ""}`}
            >
              <Building2 size={16} className="shrink-0 text-[#103B9B]" aria-hidden="true" />
              <span className="min-w-0 flex-1">
                <b className="block truncate text-[13px] text-[#172033]">{item.name}</b>
                <span className="block truncate text-[11px] text-[#64748B]">
                  {[item.type, item.location].filter(Boolean).join(" · ")}
                </span>
              </span>
              {item.hasAccount && (
                <span className="shrink-0 rounded-lg bg-[#EEF4FF] px-2 py-0.5 text-[11px] text-[#16438F]">
                  مسجّلة في البوابة
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
      {suggestion ? (
        <p className="m-0 mt-1.5 text-[11px] leading-6 text-[#A16207]">
          هل تقصد{" "}
          <button type="button" onClick={() => pick(suggestion)} className="font-bold text-[#103B9B] underline">
            {suggestion.name}
          </button>
          ؟ اخترها إذا كانت نفس الجهة.
        </p>
      ) : (
        known?.hasAccount &&
        !open && (
          <p className="m-0 mt-1.5 text-[11px] leading-6 text-[#64748B]">
            هذه الجهة مسجّلة في البوابة. تحقق أولاً من فرصها المنشورة، فقد تجد ما يناسبك وتقدّم عليه مباشرة.
          </p>
        )
      )}
    </div>
  );
}
