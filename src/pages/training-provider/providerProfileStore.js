import {
  getActiveProviderOrganization,
  updateActiveProviderOrganization,
} from "../../services/providerOrganization.js";
import { offerLock, offersOf } from "../../services/providerOffers";
import { isRecord, readJson, writeJson } from "../../services/storage";
export const PROFILE_KEY = "cis-provider-profile-v1";
export const PROFILE_EVENT = "cis-provider-profile-updated";

// Each organization keeps its own profile key in the demo browser.
// The backend will replace these keys with authenticated organization-scoped APIs.
const profileKey = (id) => `${PROFILE_KEY}:${String(id)}`;
const activeId = () => String(getActiveProviderOrganization()?.id || "");

export const SPECIALTIES = [
  "الهيدروليك والنيوماتيك",
  "إلكترونيات صناعية وتحكم",
  "التصميم والمونتاج",
  "تصميم جرافيكي للفضائيات",
  "البرمجيات وقواعد البيانات",
];

// The organization file: name, activity type, location, email, phone, available seats,
// description and accepted specialties. A new organization starts empty (no sample data).
const EMPTY_PROFILE = {
  name: "",
  activity: "",
  location: "",
  email: "",
  phone: "",
  capacity: 0,
  bio: "",
  specialties: [],
  offers: offersOf(null),
  logoName: "",
};

function canStore() {
  return typeof window !== "undefined" && !!window.localStorage;
}

export function getProviderProfile() {
  const organization = getActiveProviderOrganization();
  const organizationProfile = organization
    ? {
        organizationId: organization.id,
        name: organization.name || "",
        activity: organization.type || "",
        offers: offersOf(organization),
        location: organization.location || organization.city || "",
        email: organization.email || "",
        phone: organization.phone || organization.contact_phone || "",
        capacity: Number(organization.capacity ?? organization.seats ?? 0) || 0,
        approvalStatus: organization.status || "pending",
        reviewNote: organization.reviewNote || "",
        bio: organization.bio ?? organization.description ?? "",
        ...(organization.logoData ? { logoData: organization.logoData, logoName: organization.logoName || "" } : {}),
        specialties: Array.isArray(organization.specializations)
          ? organization.specializations.filter((value) => SPECIALTIES.includes(value))
          : [],
      }
    : {};
  const localProfile =
    canStore() && activeId() ? readJson(profileKey(activeId()), null, { accept: isRecord }) || {} : {};
  const profile = { ...EMPTY_PROFILE, ...localProfile, ...organizationProfile };
  return {
    ...profile,
    specialties: [...(profile.specialties || [])].filter((x) => SPECIALTIES.includes(x)),
    capacity: Number(profile.capacity) > 0 ? Number(profile.capacity) : 0,
  };
}

export async function saveProviderProfile(patch) {
  const next = { ...getProviderProfile(), ...patch };
  if (!canStore()) throw Error("storage-unavailable");
  const removed = getProviderProfile().offers.filter((kind) => !next.offers.includes(kind));
  if (removed.some((kind) => offerLock(activeId(), kind))) throw Error("offer-locked");
  await updateActiveProviderOrganization({
    name: next.name,
    type: next.activity,
    offers: next.offers,
    location: next.location,
    city: next.location,
    address: "",
    email: next.email,
    phone: next.phone,
    contact_phone: next.phone,
    capacity: Number(next.capacity),
    seats: Number(next.capacity),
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
