import { readDemoDb } from "../api/demoMode";
import { getOrganization } from "../pages/admin/trainingOrganizationsStore.js";
import { kindOf } from "../constants/trainingKinds";
import { getActiveProviderOrganization } from "./providerOrganization";
import { sameSpecialty } from "../constants/providerSpecialties";

// What a training organization offers the students: field training opportunities, workshops or both.
// Chosen at registration and changed from the organization's profile. The provider's portal
// (sidebar, pages, filters) follows it.
export const OFFERS = [
  { kind: "training", label: "فرص تدريب ميداني" },
  { kind: "workshop", label: "ورشات" },
];

const KINDS = OFFERS.map((item) => item.kind);

// Workshops belong to the engineering specialties only.
export const WORKSHOP_SPECIALTIES = ["الهيدروليك والنيوماتيك", "إلكترونيات صناعية وتحكم"];
export const WORKSHOP_SPECIALTIES_HINT = "تتفعّل عند اختيار تخصص «الهيدروليك والنيوماتيك» أو «إلكترونيات صناعية وتحكم».";

export const workshopAllowed = (specialties = []) =>
  specialties.some((value) => WORKSHOP_SPECIALTIES.some((item) => sameSpecialty(item, value)));

/** An organization registered before this choice existed offers both. */
export function offersOf(organization) {
  const chosen = KINDS.filter((kind) => organization?.offers?.includes?.(kind));
  return chosen.length ? chosen : KINDS;
}

export const offersText = (offers) =>
  OFFERS.filter((item) => offers.includes(item.kind))
    .map((item) => item.label)
    .join(" + ");

export const myOffers = () => offersOf(getActiveProviderOrganization());

/** False when the organization stopped offering this kind: its published items are hidden from the students. */
export const isOffered = (opportunity) =>
  offersOf(getOrganization(opportunity?.provider)).includes(kindOf(opportunity));

const CLOSED = ["draft", "rejected", "withdrawn", "completed", "certified"];

/** Why the organization cannot stop offering this kind now, or "" when it can. */
export function offerLock(organizationId, kind) {
  const db = readDemoDb();
  const own = new Set(
    db.opportunities
      .filter((item) => String(item.provider) === String(organizationId) && kindOf(item) === kind)
      .map((item) => String(item.id)),
  );
  const open = db.applications.filter(
    (item) =>
      !CLOSED.includes(item.status) &&
      item.providerDecision !== "rejected" &&
      own.has(String(item.placement?.opportunity ?? item.preferences?.[0]?.opportunity ?? item.opportunity)),
  ).length;
  if (!open) return "";
  return kind === "workshop"
    ? "لديكم طلاب بطلبات قائمة أو ورشة لم تنتهِ. أنهوا طلباتهم أولاً من صفحة «الطلاب»."
    : "لديكم طلاب بطلبات قائمة أو تدريب لم ينتهِ. أنهوا طلباتهم أولاً من صفحة «الطلاب».";
}
