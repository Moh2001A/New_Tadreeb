import { refreshAfterSaving } from "../api/accountSync";
import { readDemoDb } from "../api/demoMode";
import { must, supabase } from "../api/supabase";
import { canonicalSpecialty, sameSpecialty } from "../constants/providerSpecialties";
import { kindOf } from "../constants/trainingKinds";
import { getExternalTrainingRequests } from "./externalTrainingRequestsStore";
import { isList, readJson, replaceJson } from "./storage";

// Organizations a student can contact when no published opportunity suits them. They come from:
//   "admin":   added by the supervisor,
//   "student": written by a student in an external proposal.
// The supervisor controls what students see: a student's organization is not in this list (and not shown)
// until the supervisor shows it. Until then it is read from the proposal itself.
const STORAGE_KEY = "tadreeb-suggested-organizations-v1";
export const SUGGESTED_ORGANIZATIONS_EVENT = "tadreeb-suggested-organizations-updated";

const readAll = () => readJson(STORAGE_KEY, [], { accept: isList });

/** Replace this browser's copy with the database's rows (api/accountSync.js). */
export const setSuggestedOrganizations = (items) =>
  replaceJson(STORAGE_KEY, items, { events: [SUGGESTED_ORGANIZATIONS_EVENT] });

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

const suits = (item, kind, specialization) =>
  item.offers.includes(kind) &&
  // An empty list means every specialty.
  (!item.specializations.length || item.specializations.some((x) => sameSpecialty(x, specialization)));

/** Organizations from the students' proposals that still wait for the supervisor, one entry per organization. */
function pendingSuggestions() {
  const stored = readAll();
  const groups = new Map();
  for (const request of getExternalTrainingRequests()) {
    const key = nameKey(request.organizationName);
    if (!key || request.status === "rejected" || request.suggestionSettled) continue;
    const kind = kindOf(request);
    const known = stored.find((item) => sameName(item.name, request.organizationName));
    if (known && suits(known, kind, request.specialization)) continue;
    const item = groups.get(key) || {
      id: `REQ-${key}`,
      state: "pending",
      source: "student",
      // Already in the list, but for other specialties (or the other kind).
      knownId: known?.id || "",
      name: known?.name || request.organizationName.trim(),
      type: "",
      location: "",
      phone: "",
      contactPerson: "",
      field: "",
      note: "",
      offers: [],
      specializations: [],
      students: [],
      proposals: [],
    };
    item.type ||= request.organizationType || "";
    item.location ||= request.location || "";
    item.phone ||= request.contactPhone || "";
    item.contactPerson ||= request.contactPerson || "";
    item.field ||= request.department || "";
    if (!item.offers.includes(kind)) item.offers.push(kind);
    if (request.specialization && !item.specializations.some((x) => sameSpecialty(x, request.specialization)))
      item.specializations.push(request.specialization);
    if (request.studentName && !item.students.includes(request.studentName)) item.students.push(request.studentName);
    item.proposals.push(request.number);
    groups.set(key, item);
  }
  return [...groups.values()];
}

export const pendingSuggestionsCount = () => pendingSuggestions().length;

/** Everything on the supervisor's page; `state` is "pending", "shown" or "hidden". */
export const getSuggestedOrganizations = () => [
  ...pendingSuggestions(),
  ...readAll().map((item) => ({ ...item, state: item.hidden ? "hidden" : "shown" })),
];

const table = () => supabase.from("suggested_organizations");
const toRow = (item) => ({
  name: item.name,
  type: item.type,
  location: item.location,
  phone: item.phone,
  contact_person: item.contactPerson,
  field: item.field,
  note: item.note,
  offers: item.offers,
  specializations: item.specializations.map(canonicalSpecialty),
  hidden: Boolean(item.hidden),
});

/** Saves the change, marks the proposals behind it as decided, then refreshes the page. */
async function save(change, proposals = []) {
  if (change) await must(change);
  if (proposals.length) await must(supabase.rpc("settle_suggestions", { p_requests: proposals }));
  await refreshAfterSaving();
}

/** Add or edit an organization from the supervisor's form. A student's organization is shown once saved. */
export async function saveSuggestedOrganization(data) {
  const items = readAll();
  if (items.some((item) => item.id !== data.id && sameName(item.name, data.name)))
    throw new Error("هذه الجهة موجودة في الجهات المقترحة.");
  const known = items.some((item) => item.id === data.id);
  // The supervisor may have corrected the name or the specialties: the proposals behind it are settled.
  await save(
    known
      ? table().update(toRow(data)).eq("id", data.id)
      : table().insert({ ...toRow(data), source: data.source || "admin" }),
    data.proposals,
  );
}

/** Show an organization to the students. */
export async function showSuggestedOrganization(item) {
  if (item.state !== "pending") return save(table().update({ hidden: false }).eq("id", item.id));
  const known = readAll().find((row) => row.id === item.knownId);
  if (!known) return save(table().insert({ ...toRow(item), source: "student" }), item.proposals);
  const added = item.specializations.filter((x) => !known.specializations.some((y) => sameSpecialty(x, y)));
  const next = {
    ...known,
    hidden: false,
    offers: [...new Set([...known.offers, ...item.offers])],
    // An empty list already means every specialty.
    specializations: known.specializations.length ? [...known.specializations, ...added] : [],
    phone: known.phone || item.phone,
    contactPerson: known.contactPerson || item.contactPerson,
  };
  return save(table().update(toRow(next)).eq("id", known.id), item.proposals);
}

export const hideSuggestedOrganization = (id) => save(table().update({ hidden: true }).eq("id", id));

/** Delete an organization. The students' proposals themselves are not touched. */
export async function deleteSuggestedOrganization(item) {
  if (item.state === "pending") return save(null, item.proposals);
  return save(
    table().delete().eq("id", item.id),
    getExternalTrainingRequests()
      .filter((request) => sameName(request.organizationName, item.name))
      .map((request) => request.number),
  );
}

/** The cards a student sees for one kind (training or workshop) in the student's specialty. */
export function suggestionsFor({ specialization, kind }) {
  const published = (readDemoDb().opportunities || []).filter(
    (item) =>
      ["open", "published"].includes(item.status) &&
      kindOf(item) === kind &&
      sameSpecialty(item.specialization_name || item.specialty, specialization),
  );
  return readAll()
    .filter((item) => !item.hidden && suits(item, kind, specialization))
    .map((item) => ({
      ...item,
      // Set when the organization also has an account and published opportunities in the portal.
      openCount: published.filter((row) => sameName(row.provider_name, item.name)).length,
    }));
}
