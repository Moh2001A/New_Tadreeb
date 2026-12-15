import { ChevronLeft } from "lucide-react";

/**
 * The phone version of a list table (hidden from md up, where the table shows): one compact row per
 * record with a title, a status badge and a grey line of details, instead of a card per field.
 * rows: [{ key, title, badge, details: [..strings], onClick, trailing }]
 * statusBelow: put the badge on the details line instead of beside the title.
 */
export default function MobileRows({ rows, empty = "", statusBelow = false }) {
  if (!rows.length)
    return empty ? <p className="m-0 px-4 py-10 text-center text-[13px] text-slate-500 md:hidden">{empty}</p> : null;
  return (
    <ul className="m-0 list-none divide-y divide-[#E8EDF4] p-0 md:hidden">
      {rows.map((row) => {
        const body = (
          <>
            {statusBelow ? (
              // Name alone on the first line; status and details share the second line, centred together.
              <span className="min-w-0 flex-1">
                <b className="block truncate text-[14px] leading-6 text-[#172033]">{row.title}</b>
                <span className="mt-1 flex min-w-0 items-center gap-2">
                  {row.badge}
                  <span className="min-w-0 truncate text-[12px] leading-5 text-slate-500">
                    {(row.details || []).filter((x) => x && x !== "—").join(" · ")}
                  </span>
                </span>
              </span>
            ) : (
              <span className="min-w-0 flex-1">
                <span className="flex items-center justify-between gap-2">
                  <b className="truncate text-[14px] text-[#172033]">{row.title}</b>
                  {row.badge}
                </span>
                <span className="mt-0.5 block truncate text-[12px] text-slate-500">
                  {(row.details || []).filter((x) => x && x !== "—").join(" · ")}
                </span>
              </span>
            )}
            {row.onClick && <ChevronLeft size={16} className="shrink-0 text-slate-400" aria-hidden="true" />}
          </>
        );
        return (
          <li key={row.key} className="flex items-center">
            {row.onClick ? (
              <button
                type="button"
                onClick={row.onClick}
                className="flex min-w-0 flex-1 items-center gap-3 px-4 py-3 text-right hover:bg-slate-50"
              >
                {body}
              </button>
            ) : (
              <div className="flex min-w-0 flex-1 items-center gap-3 px-4 py-3">{body}</div>
            )}
            {row.trailing && <span className="shrink-0 pl-3">{row.trailing}</span>}
          </li>
        );
      })}
    </ul>
  );
}
