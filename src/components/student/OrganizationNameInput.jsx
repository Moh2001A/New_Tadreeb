import { useId, useState } from "react";
import OrganizationCombobox from "../shared/OrganizationCombobox";
import { goesByName, nameKey, similarity } from "../../services/organizationMatching";

/**
 * The organization's name in a proposal. While the student types, the organizations the portal already knows
 * are offered, so the same organization is not written in several ways. Any other name can still be written.
 * `organizations`: from knownOrganizations(). `onPick`: called with the chosen one.
 */
export default function OrganizationNameInput({ value, onChange, onPick, organizations, className }) {
  const id = useId();
  const [open, setOpen] = useState(false);

  const known = organizations.find((item) => goesByName(item, value));
  const exact = known && nameKey(known.name) === nameKey(value);
  const suggestion = !open && !exact && (known || organizations.find((item) => similarity({ name: value }, item)));

  return (
    <div className="relative text-[12px] sm:col-span-2">
      <label htmlFor={id} className="block font-semibold text-[#172033]">
        اسم جهة التدريب *
      </label>
      <OrganizationCombobox
        id={id}
        required
        value={value}
        onChange={onChange}
        onPick={onPick}
        organizations={organizations}
        open={open}
        setOpen={setOpen}
        placeholder="مثال: مستشفى الشفاء"
        className={className}
      />
      {suggestion ? (
        <p className="m-0 mt-1.5 text-[11px] leading-6 text-[#A16207]">
          هل تقصد{" "}
          <button type="button" onClick={() => onPick(suggestion)} className="font-bold text-[#103B9B] underline">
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
