// The specialties a training provider can accept, assign supervisors to, and target with opportunities.
export const PROVIDER_SPECIALTIES = [
  "الهيدروليك والنيوماتيك",
  "إلكترونيات صناعية وتحكم",
  "التصميم والمونتاج",
  "تصميم جرافيكي للفضائيات",
  "البرمجيات وقواعد البيانات",
];

// Older data spells some specialties differently ("الهيدروليك والنيوماتك",
// "التصميم الجرافيكي للفضائيات"). Compare them by a loose key instead of exact text.
function specialtyKey(value) {
  return String(value ?? "")
    .trim()
    .split(/\s+/)
    .map((word) => word.replace(/^و(?=ال)/, "").replace(/^ال/, ""))
    .join("")
    .replace(/[ياىأإآةه]/g, "");
}

export function sameSpecialty(a, b) {
  if (!a || !b) return false;
  return specialtyKey(a) === specialtyKey(b);
}

/** The canonical spelling from PROVIDER_SPECIALTIES, or the value itself when unknown. */
export function canonicalSpecialty(value) {
  return PROVIDER_SPECIALTIES.find((item) => sameSpecialty(item, value)) || String(value ?? "").trim();
}
