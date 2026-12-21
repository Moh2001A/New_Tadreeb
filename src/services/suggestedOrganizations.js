import { readDemoDb } from "../api/demoMode";
import { sameSpecialty } from "../constants/providerSpecialties";
import { kindOf } from "../constants/trainingKinds";
import { getOrganizations } from "../pages/admin/trainingOrganizationsStore.js";
import { offersOf } from "./providerOffers";
import { isList, readJson, writeJson } from "./storage";

// Organizations a student can contact when no published opportunity suits them. They come from:
//   "admin":      suggested by the supervisor,
//   "student":    taken from a student's proposal, when the supervisor approves it,
//   "registered": the approved organizations of the portal (read live, never stored here).
const STORAGE_KEY = "tadreeb-suggested-organizations-v1";
export const SUGGESTED_ORGANIZATIONS_EVENT = "tadreeb-suggested-organizations-updated";

const readAll = () => readJson(STORAGE_KEY, [], { accept: isList });
const writeAll = (items) => writeJson(STORAGE_KEY, items, { events: [SUGGESTED_ORGANIZATIONS_EVENT], required: true });

// The same organization written with small spelling differences counts as one.
const nameKey = (name) =>
  String(name || "")
    .replace(/[أإآ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/[\u0640\u064B-\u0652]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
const sameName = (a, b) => nameKey(a) === nameKey(b);

const approvedOrganizations = () => getOrganizations().filter((item) => item.status === "approved");
export const isRegisteredOrganization = (name) => approvedOrganizations().some((item) => sameName(item.name, name));

export const getSuggestedOrganizations = () => readAll();

/** Add or edit a suggestion from the supervisor's form. */
export function saveSuggestedOrganization(data) {
  const items = readAll();
  if (items.some((item) => item.id !== data.id && sameName(item.name, data.name)))
    throw new Error("هذه الجهة موجودة في الجهات المقترحة.");
  if (isRegisteredOrganization(data.name)) throw new Error("هذه الجهة مسجلة ومعتمدة في البوابة، وتظهر للطلاب تلقائياً.");
  const saved = data.id
    ? { ...items.find((item) => item.id === data.id), ...data }
    : { ...data, id: `SUG-${Date.now()}`, source: "admin", hidden: false, createdAt: new Date().toISOString() };
  writeAll(data.id ? items.map((item) => (item.id === saved.id ? saved : item)) : [saved, ...items]);
  return saved;
}

export function deleteSuggestedOrganization(id) {
  writeAll(readAll().filter((item) => item.id !== id));
}

export function toggleSuggestedOrganization(id) {
  writeAll(readAll().map((item) => (item.id === id ? { ...item, hidden: !item.hidden } : item)));
}

/**
 * Keep the organization of an approved proposal (its own details only, nothing about the student).
 * An organization already in the list gets the new specialty and kind instead of a second card.
 */
export function suggestFromRequest(request) {
  if (isRegisteredOrganization(request.organizationName)) return;
  const items = readAll();
  const kind = kindOf(request);
  const known = items.find((item) => sameName(item.name, request.organizationName));
  if (known) {
    if (!known.offers.includes(kind)) known.offers.push(kind);
    // An empty list means every specialty, so it stays empty.
    if (known.specializations.length && !known.specializations.some((x) => sameSpecialty(x, request.specialization)))
      known.specializations.push(request.specialization);
    known.phone ||= request.contactPhone || "";
    known.contactPerson ||= request.contactPerson || "";
    writeAll(items);
    return;
  }
  writeAll([
    {
      id: `SUG-${Date.now()}`,
      name: request.organizationName,
      type: request.organizationType || "",
      location: request.location || "",
      phone: request.contactPhone || "",
      contactPerson: request.contactPerson || "",
      field: request.department || "",
      note: "",
      offers: [kind],
      specializations: [request.specialization].filter(Boolean),
      source: "student",
      hidden: false,
      createdAt: new Date().toISOString(),
    },
    ...items,
  ]);
}

/** The cards a student sees for one kind (training or workshop) in the student's specialty. */
export function suggestionsFor({ specialization, kind }) {
  const suits = (item) =>
    item.offers.includes(kind) &&
    (!item.specializations.length || item.specializations.some((x) => sameSpecialty(x, specialization)));
  const published = readDemoDb().opportunities.filter(
    (item) =>
      ["open", "published"].includes(item.status) &&
      kindOf(item) === kind &&
      sameSpecialty(item.specialization_name || item.specialty, specialization),
  );
  const registered = approvedOrganizations().map((item) => ({
    id: `ORG-${item.id}`,
    source: "registered",
    name: item.name,
    type: item.type || "",
    location: item.location || "",
    phone: item.phone === "—" ? "" : item.phone || "",
    contactPerson: "",
    field: "",
    note: item.bio || item.description || "",
    logoData: item.logoData || "",
    offers: offersOf(item),
    specializations: Array.isArray(item.specializations) ? item.specializations : [],
    openCount: published.filter((row) => String(row.provider) === String(item.id)).length,
  }));
  const stored = readAll().filter((item) => !item.hidden && !isRegisteredOrganization(item.name));
  return [...registered, ...stored].filter(suits);
}
