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
  try { localStorage.setItem(PROVIDER_ACCOUNTS_KEY, JSON.stringify(accounts)); } catch { /* demo storage unavailable */ }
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

export function registerProviderOrganization(data) {
  const email = String(data.email || "").trim().toLowerCase();
  if (findOrganizationByEmail(email)) throw new Error("البريد الإلكتروني مرتبط بجهة تدريب مسجلة مسبقاً.");
  const { password, confirmPassword, ...organizationData } = data;
  const organization = createOrganization({
    ...organizationData,
    email,
    status: "pending",
    source: "self-registration",
    approvalStatus: "بانتظار الاعتماد",
  });

  const saveAccount = (created) => {
    if (password) {
      const accounts = readProviderAccounts().filter((item) => item.email !== email);
      accounts.push({ email, password, organizationId: String(created.id) });
      writeProviderAccounts(accounts);
    }
    return created;
  };

  return organization && typeof organization.then === "function"
    ? organization.then(saveAccount)
    : saveAccount(organization);
}

export function findRegisteredProviderAccount(email) {
  const normalized = String(email || "").trim().toLowerCase();
  return readProviderAccounts().find((item) => item.email === normalized) || null;
}

export function findProviderOrganizationByEmail(email) {
  return findOrganizationByEmail(email);
}

export function updateActiveProviderOrganization(patch, { resubmit = false } = {}) {
  const current = getActiveProviderOrganization();
  if (!current) throw new Error("لم يتم تحديد جهة التدريب الحالية.");
  const normalizedEmail = patch.email ? String(patch.email).trim().toLowerCase() : current.email;
  const duplicate = normalizedEmail && getOrganizations().some(
    (item) => String(item.id) !== String(current.id) && String(item.email || "").trim().toLowerCase() === normalizedEmail
  );
  if (duplicate) throw new Error("البريد الإلكتروني مرتبط بجهة تدريب أخرى.");
  const nextStatus = resubmit && current.status === "rejected" ? "pending" : current.status;
  const updated = saveOrganization({
    ...current,
    ...patch,
    id: current.id,
    email: patch.email ? String(patch.email).trim().toLowerCase() : current.email,
    status: nextStatus,
    ...(resubmit ? {
      approvalStatus: "بانتظار الاعتماد",
      reviewNote: "",
      requestDate: new Date().toISOString().slice(0, 10).replaceAll("-", "/"),
      resubmittedAt: new Date().toISOString(),
    } : {}),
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
