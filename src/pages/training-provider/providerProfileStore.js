import {
  getActiveProviderOrganization,
  updateActiveProviderOrganization,
} from "../../services/providerOrganization.js";
import { isList, isRecord, readJson, writeJson } from "../../services/storage";
// بيانات توضيحية لواجهة جهة التدريب فقط؛ ليست بيانات اعتماد رسمية.
export const PROFILE_KEY = "cis-provider-profile-v1";
export const RENEWAL_KEY = "cis-provider-renewals-v1";
export const PROFILE_EVENT = "cis-provider-profile-updated";
// Keep each organization's draft profile and renewal requests isolated in the demo browser.
// The backend will replace these keys with authenticated organization-scoped APIs.
const profileKey = (id) => `${PROFILE_KEY}:${String(id)}`;
const renewalKey = (id) => `${RENEWAL_KEY}:${String(id)}`;
const activeId = () => String(getActiveProviderOrganization()?.id || "1");
const providerDefaults = (organization) =>
  String(organization?.id ?? "1") === "1"
    ? DEFAULT_PROFILE
    : {
        ...DEFAULT_PROFILE,
        name: "",
        activity: "",
        location: "",
        established: "",
        email: "",
        phone: "",
        capacity: 0,
        currentTrainees: 0,
        bio: "",
        specialties: [],
      };
// The organization's own key first; organization 1 may still have data under the older shared key.
function readScoped(scopedKey, legacyKey, fallback, accept) {
  return (
    readJson(scopedKey, null, { accept }) ??
    (activeId() === "1" ? readJson(legacyKey, null, { accept }) : null) ??
    fallback
  );
}

export const SPECIALTIES = [
  "الهيدروليك والنيوماتيك",
  "إلكترونيات صناعية وتحكم",
  "التصميم والمونتاج",
  "تصميم جرافيكي للفضائيات",
  "البرمجيات وقواعد البيانات",
];

export const DEFAULT_PROFILE = {
  name: "شركة القدس للاتصالات",
  activity: "تقنية معلومات واتصالات",
  location: "غزة - الرمال",
  established: "2008",
  email: "info@alquds-tel.ps",
  phone: "0599000000",
  capacity: 20,
  currentTrainees: 14,
  bio: "شركة رائدة في حلول الاتصالات وتطوير البرمجيات، وتستقبل طلاب كلية الهندسة وتكنولوجيا المعلومات سنويًا.",
  specialties: [...SPECIALTIES],
  // The logo is only held as a temporary object URL for preview, never in storage.
  logoName: "",
};

export const DEFAULT_DOCUMENTS = [
  { id: "trade", name: "السجل التجاري", expiration: "2026/08/31", note: "ساري حتى", downloadUrl: null },
  { id: "license", name: "ترخيص مزاولة المهنة", expiration: "2026/03/31", note: "ساري حتى", downloadUrl: null },
  { id: "contract", name: "اتفاقية التدريب مع الكلية", expiration: "2025/09/01", note: "موقعة", downloadUrl: null },
];

export const DEFAULT_STAGES = [
  { name: "تقديم طلب الاعتماد", date: "2025/08/01" },
  { name: "مراجعة المستندات", date: "2025/08/10" },
  { name: "زيارة ميدانية", date: "2025/08/20" },
  { name: "اعتماد الجهة", date: "2025/09/01" },
];

function canStore() {
  return typeof window !== "undefined" && !!window.localStorage;
}
export function getProviderProfile() {
  const organization = getActiveProviderOrganization();
  const defaults = providerDefaults(organization);
  const organizationProfile = organization
    ? {
        organizationId: organization.id,
        name: organization.name,
        activity: organization.type || defaults.activity,
        location: organization.location || defaults.location,
        email: organization.email || defaults.email,
        phone: organization.phone || defaults.phone,
        capacity: Number(organization.capacity ?? organization.seats ?? defaults.capacity),
        approvalStatus: organization.status || "pending",
        reviewNote: organization.reviewNote || "",
        bio: organization.bio ?? organization.description ?? defaults.bio,
        contactName: organization.contact_name ?? organization.supervisor ?? "",
        contactPhone: organization.contact_phone ?? organization.phone ?? "",
        registrationNumber: organization.registrationNumber ?? "",
        ...(organization.established != null ? { established: organization.established } : {}),
        ...(organization.website != null ? { website: organization.website } : {}),
        ...(organization.logoData ? { logoData: organization.logoData, logoName: organization.logoName || "" } : {}),
        specialties:
          Array.isArray(organization.specializations) && organization.specializations.length
            ? organization.specializations.filter((value) => SPECIALTIES.includes(value))
            : [...defaults.specialties],
      }
    : {};
  if (!canStore())
    return {
      ...defaults,
      ...organizationProfile,
      specialties: [...(organizationProfile.specialties || defaults.specialties)],
    };
  const localProfile = readScoped(profileKey(activeId()), PROFILE_KEY, {}, isRecord);
  return {
    ...defaults,
    ...localProfile,
    ...organizationProfile,
    specialties:
      Array.isArray(organizationProfile.specialties) && organizationProfile.specialties.length
        ? organizationProfile.specialties.filter((x) => SPECIALTIES.includes(x))
        : Array.isArray(localProfile.specialties)
          ? localProfile.specialties.filter((x) => SPECIALTIES.includes(x))
          : [...defaults.specialties],
    capacity:
      Number.isFinite(Number(organizationProfile.capacity ?? localProfile.capacity)) &&
      Number(organizationProfile.capacity ?? localProfile.capacity) > 0
        ? Number(organizationProfile.capacity ?? localProfile.capacity)
        : defaults.capacity,
    currentTrainees: Number(organization?.currentTrainees ?? 0),
  };
}
export async function saveProviderProfile(patch) {
  const next = { ...getProviderProfile(), ...patch };
  if (!canStore()) throw Error("storage-unavailable");
  await updateActiveProviderOrganization({
    name: next.name,
    type: next.activity,
    location: next.location,
    email: next.email,
    phone: next.phone,
    capacity: Number(next.capacity),
    seats: Number(next.capacity),
    supervisor: next.contactName || "",
    contact_name: next.contactName || "",
    contact_phone: next.contactPhone || next.phone,
    established: next.established,
    website: next.website,
    registrationNumber: next.registrationNumber,
    bio: next.bio,
    description: next.bio,
    specializations: next.specialties,
    // Kept on the organization itself so the logo shows wherever the organization does
    // (the provider's header, the administration's organization page).
    logoData: next.logoData || "",
    logoName: next.logoName || "",
  });
  writeJson(profileKey(activeId()), next, { events: [PROFILE_EVENT], required: true });
  return next;
}
export function resubmitProviderAccreditation() {
  const current = getActiveProviderOrganization();
  if (!current || current.status !== "rejected") return false;
  updateActiveProviderOrganization({}, { resubmit: true });
  window.dispatchEvent(new Event(PROFILE_EVENT));
  return true;
}
export function getRenewalRequests() {
  if (!canStore()) return [];
  return readScoped(renewalKey(activeId()), RENEWAL_KEY, [], isList);
}
export function saveRenewalRequest({ documentName, notes }) {
  if (!canStore()) throw Error("storage-unavailable");
  const request = {
    id: `renewal-${Date.now()}`,
    organizationId: activeId(),
    documentName: documentName.trim(),
    notes: notes.trim(),
    status: "local-draft",
    createdAt: new Date().toISOString(),
  };
  writeJson(renewalKey(activeId()), [request, ...getRenewalRequests()], { events: [PROFILE_EVENT], required: true });
  return request;
}
