import { useState } from "react";
import { Building2 } from "lucide-react";
import { findOrganizations, nameKey } from "../../services/organizationMatching";

const STATE_LABELS = { pending: "بانتظار قرارك", hidden: "مخفية" };

/**
 * A name field that offers the organizations already in the portal while the name is typed.
 * Any other name can still be written. `open` / `setOpen` belong to the parent, which shows its own
 * notes when the list is closed. `onPick`: called with the chosen organization.
 */
export default function OrganizationCombobox({
  id,
  value,
  onChange,
  onPick,
  organizations,
  open,
  setOpen,
  listExact = false,
  className,
  ...input
}) {
  const [active, setActive] = useState(-1);
  const matches = findOrganizations(value, organizations);
  // The student has just written or picked this very name: nothing left to offer.
  const done = !listExact && matches.some((item) => nameKey(item.name) === nameKey(value));
  const showList = open && matches.length > 0 && !done;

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
      const from = active < 0 && step < 0 ? 0 : active;
      setActive((from + step + matches.length) % matches.length);
    } else if (event.key === "Enter" && matches[active]) {
      event.preventDefault();
      pick(matches[active]);
    } else if (event.key === "Escape") {
      // Closes the list only, not the dialog around it.
      event.stopPropagation();
      setOpen(false);
    }
  };

  return (
    <span className="relative block">
      <input
        {...input}
        id={id}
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
        className={className}
      />
      {showList && (
        <ul
          id={`${id}-list`}
          role="listbox"
          aria-label="جهات موجودة في البوابة"
          className="absolute inset-x-0 top-full z-20 m-0 mt-1 max-h-[260px] list-none overflow-y-auto rounded-lg border border-[#DCE3EC] bg-white p-1 shadow-[0_10px_30px_rgba(15,23,42,.14)]"
        >
          {matches.map((item, index) => {
            const label = item.hasAccount ? "مسجّلة في البوابة" : STATE_LABELS[item.state];
            return (
              <li
                key={item.key || item.id}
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
                  <span className="block truncate text-[11px] font-normal text-[#64748B]">
                    {[item.type, item.location].filter(Boolean).join(" · ")}
                  </span>
                </span>
                {label && (
                  <span className="shrink-0 rounded-lg bg-[#EEF4FF] px-2 py-0.5 text-[11px] font-normal text-[#16438F]">
                    {label}
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </span>
  );
}
