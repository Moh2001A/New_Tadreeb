import { Search, X } from "lucide-react";

function Chips({ label, items, value, onChange, className }) {
  return (
    <div className={`${className} flex flex-wrap items-center justify-start gap-[6px]`}>
      <span className="ml-1 text-[11px] text-[#64748B]">{label}</span>
      {items.map(([key, text]) => (
        <button
          type="button"
          key={key}
          onClick={() => onChange(key)}
          aria-pressed={value === key}
          className={`tadreeb-filter min-h-[34px] rounded-lg border px-3 text-[11px] font-medium transition sm:px-4 ${
            value === key
              ? "border-[#103B9B] bg-[#103B9B] text-white"
              : "border-[#103B9B] bg-white text-[#103B9B] hover:bg-[#F0F4FF]"
          }`}
        >
          {text}
        </button>
      ))}
    </div>
  );
}

/**
 * Search box with status chips underneath, in one white card: the same sizes and colours as the
 * student opportunities page (no filter button). items: [[key, label], ...].
 * more: a second row of chips, { label, items, value, onChange }.
 */
export default function SearchFilterBox({
  query,
  onQuery,
  placeholder,
  label = "الحالة:",
  items,
  value,
  onChange,
  more,
  className = "mb-4",
}) {
  return (
    <section
      className={`${className} rounded-xl border border-[#E1E7EF] bg-white p-3.5 shadow-[0_1px_3px_rgba(15,23,42,0.03)] sm:p-4`}
    >
      <div className="flex h-[36px] min-h-[36px] min-w-0 items-center gap-2 rounded-lg border border-[#DCE3EC] px-3 focus-within:border-[#103B9B] sm:h-[38px] sm:min-h-[38px]">
        <Search size={17} className="shrink-0 text-[#94A3B8]" aria-hidden="true" />
        <input
          type="text"
          value={query}
          onChange={(e) => onQuery(e.target.value)}
          aria-label={placeholder}
          placeholder={placeholder}
          className="h-full min-h-0 w-full min-w-0 border-0 bg-transparent py-0 text-[12px] leading-normal outline-none placeholder:text-[#A0AAB8]"
        />
        {query && (
          <button type="button" onClick={() => onQuery("")} aria-label="مسح البحث" className="text-[#94A3B8]">
            <X size={15} />
          </button>
        )}
      </div>
      <Chips label={label} items={items} value={value} onChange={onChange} className="mt-3 sm:mt-4" />
      {more && <Chips {...more} className="mt-2" />}
    </section>
  );
}
