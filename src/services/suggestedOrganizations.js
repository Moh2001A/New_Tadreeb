import { readDemoDb } from "../api/demoMode";
import { sameSpecialty } from "../constants/providerSpecialties";
import { kindOf } from "../constants/trainingKinds";
import { getExternalTrainingRequests } from "./externalTrainingRequestsStore";
import { isList, readJson, writeJson } from "./storage";

// Organizations a student can contact when no published opportunity suits them. They come from:
//   "admin":   added by the supervisor,
//   "student": written by a student in an external proposal.
// The supervisor controls what students see: a student's organization is not stored here (and not shown)
// until the supervisor shows it. Until then it is read from the proposal itself.
const STORAGE_KEY = "tadreeb-suggested-organizations-v1";
// Proposals whose organization the supervisor already decided on, so it does not wait again.
const SETTLED_KEY = "tadreeb-suggested-settled-v1";
export const SUGGESTED_ORGANIZATIONS_EVENT = "tadreeb-suggested-organizations-updated";

const events = [SUGGESTED_ORGANIZATIONS_EVENT];
const readAll = () => readJson(STORAGE_KEY, [], { accept: isList });
const writeAll = (items) => writeJson(STORAGE_KEY, items, { events, required: true });
const readSettled = () => readJson(SETTLED_KEY, [], { accept: isList });
const settle = (keys) => writeJson(SETTLED_KEY, [...new Set([...readSettled(), ...keys])], { events, required: true });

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
// A proposal sent again with another organization is a new decision, so the name is part of the key.
const proposalKey = (request) => `${request.id}|${nameKey(request.organizationName)}`;

const suits = (item, kind, specialization) =>
  item.offers.includes(kind) &&
  // An empty list means every specialty.
  (!item.specializations.length || item.specializations.some((x) => sameSpecialty(x, specialization)));

/** Organizations from the students' proposals that still wait for the supervisor, one entry per organization. */
function pendingSuggestions() {
  const stored = readAll();
  const settled = new Set(readSettled());
  const groups = new Map();
  for (const request of getExternalTrainingRequests()) {
    const key = nameKey(request.organizationName);
    if (!key || request.status === "rejected" || settled.has(proposalKey(request))) continue;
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
    item.proposals.push(proposalKey(request));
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

const newRecord = ({ name, type, location, phone, contactPerson, field, note, offers, specializations, source }) => ({
  id: `SUG-${Date.now()}`,
  name,
  type,
  location,
  phone,
  contactPerson,
  field,
  note,
  offers,
  specializations,
  source: source || "admin",
  hidden: false,
  createdAt: new Date().toISOString(),
});

/** Add or edit an organization from the supervisor's form. A student's organization is shown once saved. */
export function saveSuggestedOrganization(data) {
  const items = readAll();
  if (items.some((item) => item.id !== data.id && sameName(item.name, data.name)))
    throw new Error("هذه الجهة موجودة في الجهات المقترحة.");
  const current = items.find((item) => item.id === data.id);
  const { state, ...fields } = data;
  void state;
  if (current) writeAll(items.map((item) => (item === current ? { ...current, ...fields } : item)));
  else writeAll([newRecord(data), ...items]);
  // The supervisor may have corrected the name or the specialties: the proposals behind it are settled.
  if (data.proposals) settle(data.proposals);
}

/** Show an organization to the students. */
export function showSuggestedOrganization(item) {
  const items = readAll();
  if (item.state !== "pending") {
    writeAll(items.map((row) => (row.id === item.id ? { ...row, hidden: false } : row)));
    return;
  }
  settle(item.proposals);
  const known = items.find((row) => row.id === item.knownId);
  if (!known) {
    writeAll([newRecord(item), ...items]);
    return;
  }
  known.hidden = false;
  known.offers = [...new Set([...known.offers, ...item.offers])];
  if (known.specializations.length)
    known.specializations.push(
      ...item.specializations.filter((x) => !known.specializations.some((y) => sameSpecialty(x, y))),
    );
  known.phone ||= item.phone;
  known.contactPerson ||= item.contactPerson;
  writeAll(items);
}

export function hideSuggestedOrganization(id) {
  writeAll(readAll().map((item) => (item.id === id ? { ...item, hidden: true } : item)));
}

/** Delete an organization. The students' proposals themselves are not touched. */
export function deleteSuggestedOrganization(item) {
  if (item.state === "pending") {
    settle(item.proposals);
    return;
  }
  settle(
    getExternalTrainingRequests()
      .filter((request) => sameName(request.organizationName, item.name))
      .map(proposalKey),
  );
  writeAll(readAll().filter((row) => row.id !== item.id));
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
