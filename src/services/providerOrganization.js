import { must, supabase } from "../api/supabase";
import { getOrganization, saveOrganization } from "../pages/admin/trainingOrganizationsStore.js";
import { readJson, readText, removeKey, writeText } from "./storage";
import { createAccount } from "./studentRegistrations";

export const ACTIVE_PROVIDER_ORGANIZATION_KEY = "cis-active-provider-organization-v1";
export const PROVIDER_ORGANIZATION_EVENT = "cis-provider-organization-updated";

const PROVIDER_DOCUMENT_DB = "tadreeb-provider-documents";
const PROVIDER_DOCUMENT_STORE = "documents";

function openProviderDocumentDB() {
  return new Promise((resolve, reject) => {
    if (!browser() || !("indexedDB" in window)) {
      reject(new Error("تخزين الملفات غير متاح في هذا المتصفح."));
      return;
    }
    const request = indexedDB.open(PROVIDER_DOCUMENT_DB, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(PROVIDER_DOCUMENT_STORE)) {
        db.createObjectStore(PROVIDER_DOCUMENT_STORE, { keyPath: "id" });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error("تعذر فتح مخزن الوثائق."));
  });
}

export async function getProviderRegistrationDocument(documentId) {
  if (!documentId) return null;
  const db = await openProviderDocumentDB();
  const result = await new Promise((resolve, reject) => {
    const tx = db.transaction(PROVIDER_DOCUMENT_STORE, "readonly");
    const request = tx.objectStore(PROVIDER_DOCUMENT_STORE).get(String(documentId));
    request.onsuccess = () => resolve(request.result || null);
    request.onerror = () => reject(request.error || new Error("تعذر قراءة وثيقة الجهة."));
  });
  db.close();
  return result;
}

const browser = () => typeof window !== "undefined";

export function setActiveProviderOrganization(id) {
  if (!browser()) return;
  writeText(ACTIVE_PROVIDER_ORGANIZATION_KEY, String(id), { session: true });
  window.dispatchEvent(new Event(PROVIDER_ORGANIZATION_EVENT));
}

export function clearActiveProviderOrganization() {
  if (!browser()) return;
  removeKey(ACTIVE_PROVIDER_ORGANIZATION_KEY, { session: true });
  window.dispatchEvent(new Event(PROVIDER_ORGANIZATION_EVENT));
}

export function getActiveProviderOrganizationId() {
  if (!browser()) return "";
  // A new tab has no session storage yet: the signed-in account knows its organization.
  const signedIn = readJson("tadreeb-user-v1", null)?.organization_id;
  return String(readText(ACTIVE_PROVIDER_ORGANIZATION_KEY, { session: true }) || signedIn || "");
}

export function getActiveProviderOrganization() {
  return getOrganization(getActiveProviderOrganizationId());
}

const myOrganization = () => must(supabase.from("organizations").select("id, status").maybeSingle());

export async function registerProviderOrganization(data) {
  const organization = await createAccount({
    email: data.email,
    password: data.password,
    form: {
      role: "provider",
      full_name: data.name,
      type: data.type,
      city: data.city,
      address: data.address,
      phone: data.phone,
      description: data.description,
      offers: data.offers,
    },
    created: myOrganization,
    again: async () => {
      const current = await myOrganization();
      if (current?.status !== "rejected") throw new Error("هذا البريد الإلكتروني مستخدم في حساب آخر.");
      await must(
        supabase
          .from("organizations")
          .update({
            name: data.name,
            type: data.type,
            city: data.city,
            address: data.address,
            location: data.location,
            phone: data.phone,
            bio: data.description,
            offers: data.offers,
          })
          .eq("id", current.id),
      );
      await must(supabase.rpc("resubmit_my_organization"));
      return current;
    },
  });
  // The request's number is unknown until the email is confirmed, when confirmation is on.
  return { id: organization?.id ?? "", name: data.name };
}

export async function updateActiveProviderOrganization(patch) {
  const current = getActiveProviderOrganization();
  if (!current) throw new Error("لم يتم تحديد جهة التدريب الحالية.");
  const updated = await saveOrganization({ ...patch, id: current.id });
  window.dispatchEvent(new Event(PROVIDER_ORGANIZATION_EVENT));
  return updated;
}
