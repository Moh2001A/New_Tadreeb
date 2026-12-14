import { pushRoleNotification } from "./roleNotifications";
import {
  createOrganization,
  findOrganizationByEmail,
  getOrganization,
  getOrganizations,
  saveOrganization,
} from "../pages/admin/trainingOrganizationsStore.js";

export const ACTIVE_PROVIDER_ORGANIZATION_KEY = "cis-active-provider-organization-v1";
export const PROVIDER_ORGANIZATION_EVENT = "cis-provider-organization-updated";
const PROVIDER_ACCOUNTS_KEY = "tadreeb-provider-accounts-v1";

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

export async function saveProviderRegistrationDocument(organizationId, file) {
  if (!file) return null;
  const db = await openProviderDocumentDB();
  const id = `provider-document-${organizationId}`;
  await new Promise((resolve, reject) => {
    const tx = db.transaction(PROVIDER_DOCUMENT_STORE, "readwrite");
    tx.objectStore(PROVIDER_DOCUMENT_STORE).put({
      id,
      organizationId: String(organizationId),
      name: file.name,
      type: file.type || "application/pdf",
      size: file.size,
      blob: file,
      savedAt: new Date().toISOString(),
    });
    tx.oncomplete = resolve;
    tx.onerror = () => reject(tx.error || new Error("تعذر حفظ وثيقة الجهة."));
    tx.onabort = () => reject(tx.error || new Error("تم إلغاء حفظ وثيقة الجهة."));
  });
  db.close();
  return {
    documentId: id,
    documentName: file.name,
    documentType: file.type || "application/pdf",
    documentSize: file.size,
  };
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

function readProviderAccounts() {
  if (!browser()) return [];
  try {
    const parsed = JSON.parse(localStorage.getItem(PROVIDER_ACCOUNTS_KEY) || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeProviderAccounts(accounts) {
  if (!browser()) return;
  try {
    localStorage.setItem(PROVIDER_ACCOUNTS_KEY, JSON.stringify(accounts));
  } catch {
    /* demo storage unavailable */
  }
}

export function setActiveProviderOrganization(id) {
  if (!browser()) return;
  sessionStorage.setItem(ACTIVE_PROVIDER_ORGANIZATION_KEY, String(id));
  window.dispatchEvent(new Event(PROVIDER_ORGANIZATION_EVENT));
}

export function clearActiveProviderOrganization() {
  if (!browser()) return;
  sessionStorage.removeItem(ACTIVE_PROVIDER_ORGANIZATION_KEY);
  window.dispatchEvent(new Event(PROVIDER_ORGANIZATION_EVENT));
}

export function getActiveProviderOrganizationId() {
  if (!browser()) return "1";
  const stored = sessionStorage.getItem(ACTIVE_PROVIDER_ORGANIZATION_KEY);
  if (stored && getOrganization(stored)) return String(stored);
  const legacy = getOrganizations().find((item) => item.name === "شركة القدس للاتصالات");
  return String(legacy?.id ?? "1");
}

export function getActiveProviderOrganization() {
  return getOrganization(getActiveProviderOrganizationId());
}

export async function registerProviderOrganization(data) {
  const email = String(data.email || "")
    .trim()
    .toLowerCase();
  if (findOrganizationByEmail(email)) throw new Error("البريد الإلكتروني مرتبط بجهة تدريب مسجلة مسبقاً.");
  const { password, confirmPassword, documentFile, ...organizationData } = data;
  const organization = await createOrganization({
    ...organizationData,
    email,
    status: "pending",
    source: "self-registration",
    approvalStatus: "بانتظار الاعتماد",
  });
  if (!organization) throw new Error("تعذر إنشاء طلب جهة التدريب.");
  pushRoleNotification({
    audience: "admin",
    kind: "organization",
    title: "طلب تسجيل جهة تدريب جديدة",
    message: `${organization.name || organizationData.name || "جهة تدريب"} أرسلت طلب انضمام بانتظار اعتمادك.`,
    target: "/admin/training-organizations",
  });
  if (documentFile) {
    try {
      const documentMeta = await saveProviderRegistrationDocument(organization.id, documentFile);
      const updated = saveOrganization({ ...organization, ...documentMeta });
      Object.assign(organization, updated || documentMeta);
    } catch (error) {
      // Keep the registration pending but surface the storage failure so the user can retry.
      throw new Error(error?.message || "تعذر حفظ وثيقة الجهة.");
    }
  }
  if (password) {
    const accounts = readProviderAccounts().filter((item) => item.email !== email);
    accounts.push({ email, password, organizationId: String(organization.id) });
    writeProviderAccounts(accounts);
  }
  return organization;
}

export function findRegisteredProviderAccount(email) {
  const normalized = String(email || "")
    .trim()
    .toLowerCase();
  return readProviderAccounts().find((item) => item.email === normalized) || null;
}

export function findProviderOrganizationByEmail(email) {
  return findOrganizationByEmail(email);
}

export function updateActiveProviderOrganization(patch, { resubmit = false } = {}) {
  const current = getActiveProviderOrganization();
  if (!current) throw new Error("لم يتم تحديد جهة التدريب الحالية.");
  const normalizedEmail = patch.email ? String(patch.email).trim().toLowerCase() : current.email;
  const duplicate =
    normalizedEmail &&
    getOrganizations().some(
      (item) =>
        String(item.id) !== String(current.id) &&
        String(item.email || "")
          .trim()
          .toLowerCase() === normalizedEmail,
    );
  if (duplicate) throw new Error("البريد الإلكتروني مرتبط بجهة تدريب أخرى.");
  const nextStatus = resubmit && current.status === "rejected" ? "pending" : current.status;
  const updated = saveOrganization({
    ...current,
    ...patch,
    id: current.id,
    email: patch.email ? String(patch.email).trim().toLowerCase() : current.email,
    status: nextStatus,
    ...(resubmit
      ? {
          approvalStatus: "بانتظار الاعتماد",
          reviewNote: "",
          requestDate: new Date().toISOString().slice(0, 10).replaceAll("-", "/"),
          resubmittedAt: new Date().toISOString(),
        }
      : {}),
  });
  const notify = (value) => {
    if (browser()) window.dispatchEvent(new Event(PROVIDER_ORGANIZATION_EVENT));
    return value;
  };
  return updated && typeof updated.then === "function" ? updated.then(notify) : notify(updated);
}

export function isActiveProviderApproved() {
  return getActiveProviderOrganization()?.status === "approved";
}
