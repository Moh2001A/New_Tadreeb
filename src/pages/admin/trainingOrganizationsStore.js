// The training organizations this account may see, copied from the database (api/accountSync.js).
// Changes go to the database first, then the copy is refreshed.
import { syncAccount } from "../../api/accountSync";
import { must, removePicture, supabase, uploadPicture } from "../../api/supabase";
import { localDate } from "../../services/trainingEvaluation";
import { PROVIDER_SPECIALTIES } from "../../constants/providerSpecialties";
import { isList, readJson, writeJson } from "../../services/storage";

export const ORGANIZATIONS_EVENT = "admin-organizations-updated";
const DEMO_ORGANIZATIONS_KEY = "tadreeb-demo-organizations-v1";

let cachedProviders = [];
let hasFetched = false;
let isFetching = false;

const readDemoOrganizations = () => readJson(DEMO_ORGANIZATIONS_KEY, [], { accept: isList });

/** Replace this browser's copy with the database's rows. */
export function setOrganizations(rows) {
  if (JSON.stringify(readDemoOrganizations()) === JSON.stringify(rows)) return;
  writeJson(DEMO_ORGANIZATIONS_KEY, rows);
  refreshOrganizations();
}

function mapProvider(p) {
  const status =
    p.status === "approved" ? "approved" : p.status === "rejected" || p.status === "suspended" ? "rejected" : "pending";
  return {
    ...p,
    id: p.id,
    name: p.name,
    type: p.type || p.sector || "تقنية معلومات",
    sector: p.sector || p.type || "تقنية معلومات",
    location: p.location || `${p.city || "غزة"}${p.address ? " - " + p.address : ""}`,
    city: p.city || "غزة",
    address: p.address || "",
    students: p.capacity ?? p.students ?? 10,
    capacity: p.capacity ?? p.students ?? 10,
    status,
    approvalStatus: status === "approved" ? "معتمدة" : status === "rejected" ? "مرفوضة" : "بانتظار الاعتماد",
    phone: p.phone || p.contact_phone || "—",
    email: p.contact_email || p.email || "—",
    supervisor: p.contact_name || p.supervisor || "—",
    contact_name: p.contact_name || p.supervisor || "",
    contact_phone: p.contact_phone || p.phone || "",
    contact_email: p.contact_email || p.email || "",
    requestDate: p.requestDate || localDate(p.created_at).replaceAll("-", "/"),
    source: p.source || "django",
  };
}

export function refreshOrganizations() {
  if (isFetching) return;
  cachedProviders = readDemoOrganizations().map(mapProvider);
  hasFetched = true;
  if (typeof window !== "undefined") window.dispatchEvent(new Event(ORGANIZATIONS_EVENT));
}

if (typeof window !== "undefined") {
  refreshOrganizations();
  window.addEventListener("storage", (event) => {
    if (event.key === DEMO_ORGANIZATIONS_KEY) {
      cachedProviders = readDemoOrganizations().map(mapProvider);
      hasFetched = true;
      window.dispatchEvent(new Event(ORGANIZATIONS_EVENT));
    }
  });
}

export function getOrganizations({ includeDeleted = false } = {}) {
  void includeDeleted;
  if (!hasFetched && !isFetching) refreshOrganizations();
  return cachedProviders;
}

export function getOrganization(id) {
  if (id == null) return null;
  if (!hasFetched && !isFetching) refreshOrganizations();
  return cachedProviders.find((item) => String(item.id) === String(id)) || null;
}

const shown = (value) =>
  String(value ?? "")
    .replace(/^—$/, "")
    .trim();

/** Save the organization's own details (not the approval) and return the saved organization. */
export async function saveOrganization(org) {
  const current = getOrganization(org?.id);
  if (!current || !shown(org.name)) throw new Error("بيانات جهة التدريب غير صالحة");
  const next = { ...current, ...org };

  let logoPath = next.logoPath || "";
  if (!next.logoData) logoPath = "";
  else if (next.logoData.startsWith("data:")) logoPath = await uploadPicture("images", "logo", next.logoData);

  await must(
    supabase
      .from("organizations")
      .update({
        name: shown(next.name),
        type: shown(next.type),
        city: shown(next.city),
        address: shown(next.address),
        location: shown(next.location),
        email: shown(next.email).toLowerCase(),
        phone: shown(next.phone),
        contact_name: shown(next.supervisor),
        bio: shown(next.bio),
        capacity: Number(next.capacity) || 0,
        offers: next.offers,
        specializations: (next.specializations || []).filter((item) => PROVIDER_SPECIALTIES.includes(item)),
        logo_path: logoPath,
      })
      .eq("id", current.id),
  );
  if (logoPath !== current.logoPath) removePicture("images", current.logoPath);
  await syncAccount({ fresh: true });
  return getOrganization(current.id);
}

/** The administration's decision on a registration request. */
export async function reviewOrganization(id, approve, note = "") {
  await must(
    supabase.rpc("review_organization", { p_organization: Number(id), p_approve: approve, p_note: note.trim() }),
  );
  await syncAccount({ fresh: true });
  return getOrganization(id);
}

/** Delete the organization with its login account. */
export async function deleteOrganization(id) {
  await must(supabase.rpc("delete_organization", { p_organization: Number(id) }));
  await syncAccount({ fresh: true });
}
