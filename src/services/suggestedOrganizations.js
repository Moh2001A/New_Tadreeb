import { refreshAfterSaving, runAndSync } from "../api/accountSync";
import { readDemoDb } from "../api/demoMode";
import { must, supabase } from "../api/supabase";
import { canonicalSpecialty, sameSpecialty } from "../constants/providerSpecialties";
import { kindOf } from "../constants/trainingKinds";
import { getExternalTrainingRequests } from "./externalTrainingRequestsStore";
import { getOrganizations } from "../pages/admin/trainingOrganizationsStore";
import { goesByName, nameKey, sameName, similarity } from "./organizationMatching";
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

/** Organizations with an approved account in the portal. */
const registered = () => getOrganizations().filter((item) => item.status === "approved");

const suits = (item, kind, specialization) =>
  item.offers.includes(kind) &&
  // An empty list means every specialty.
  (!item.specializations.length || item.specializations.some((x) => sameSpecialty(x, specialization)));

/** Organizations from the students' proposals that still wait for the supervisor, one entry per organization. */
function pendingSuggestions() {
  const stored = readAll();
  const accounts = registered();
  const groups = new Map();
  for (const request of getExternalTrainingRequests()) {
    const key = nameKey(request.organizationName);
    if (!key || request.status === "rejected" || request.suggestionSettled) continue;
    const kind = kindOf(request);
    // The supervisor merged this name into an organization that has an account.
    if (accounts.some((item) => (item.aliases || []).some((alias) => sameName(alias, request.organizationName))))
      continue;
    const known = stored.find((item) => goesByName(item, request.organizationName));
    if (known && suits(known, kind, request.specialization)) continue;
    const group = known ? nameKey(known.name) : key;
    const item = groups.get(group) || {
      id: `REQ-${group}`,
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
      aliases: [],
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
    groups.set(group, item);
  }
  return [...groups.values()];
}

export const pendingSuggestionsCount = () => pendingSuggestions().length;

/** Everything on the supervisor's page; `state` is "pending", "shown" or "hidden". */
export function getSuggestedOrganizations() {
  const accounts = registered();
  const requests = getExternalTrainingRequests();
  const proposers = (item) => [
    ...new Set(requests.filter((r) => r.studentName && goesByName(item, r.organizationName)).map((r) => r.studentName)),
  ];
  return [
    ...pendingSuggestions(),
    ...readAll().map((item) => ({ ...item, state: item.hidden ? "hidden" : "shown", students: proposers(item) })),
  ].map((item) => ({ ...item, hasAccount: accounts.some((account) => goesByName(account, item.name)) }));
}

/**
 * What an organization can be merged into: the others on the page, then the ones with an account.
 * `why` is set ("phone" or "name") when it looks like the same organization; those come first.
 */
export function mergeTargets(item) {
  const own = [item.id, item.knownId].filter(Boolean);
  return [
    ...getSuggestedOrganizations().filter((other) => !own.includes(other.id) && !other.knownId),
    ...registered().map((account) => ({ ...account, state: "registered" })),
  ]
    .map((other) => ({ ...other, key: `${other.state === "registered" ? "ORG" : "SUG"}-${other.id}` }))
    .map((other) => ({ ...other, why: similarity(item, other) }))
    .sort((a, b) => Boolean(b.why) - Boolean(a.why));
}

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
  if (items.some((item) => item.id !== data.id && goesByName(item, data.name)))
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
      .filter((request) => goesByName(item, request.organizationName))
      .map((request) => request.number),
  );
}

/**
 * Merge an organization into another one, which keeps its own name and details and gains the specialties.
 * The merged name is remembered: a later proposal under it counts with the same organization.
 * `show`: whether students see the result, when it was still waiting for a decision.
 */
export async function mergeSuggestedOrganization(item, target, { show = true } = {}) {
  let into = target;
  if (target.state === "pending") {
    const added = () => readAll().find((row) => sameName(row.name, target.name));
    // Already added when a first try stopped half way.
    if (!added()) await save(table().insert({ ...toRow(target), hidden: !show, source: "student" }), target.proposals);
    into = added();
    if (!into) throw new Error("تعذر إكمال الدمج. حدّث الصفحة وحاول مرة أخرى.");
  }
  const pending = item.state === "pending";
  await runAndSync("merge_suggestion", {
    p_name: item.name,
    p_from: pending ? null : Number(item.id),
    p_into: target.state === "registered" ? null : Number(into.id),
    p_organization: target.state === "registered" ? Number(target.id) : null,
    p_offers: item.offers,
    p_specializations: item.specializations.map(canonicalSpecialty),
    p_phone: item.phone,
    p_contact: item.contactPerson,
    p_requests: pending
      ? item.proposals
      : getExternalTrainingRequests()
          .filter((request) => goesByName(item, request.organizationName))
          .map((request) => request.number),
  });
}

/** Organizations a student can pick by name when proposing one: those shown to students, and those with an account. */
export function knownOrganizations() {
  const accounts = registered();
  const shown = readAll()
    .filter((item) => !item.hidden)
    .map((item) => ({ ...item, hasAccount: accounts.some((account) => goesByName(account, item.name)) }));
  return [
    ...shown,
    ...accounts
      .filter((account) => !shown.some((item) => goesByName(account, item.name) || goesByName(item, account.name)))
      .map(({ id, name, type, location, aliases }) => ({
        id: `ORG-${id}`,
        name,
        type,
        location,
        aliases,
        hasAccount: true,
      })),
  ];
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
