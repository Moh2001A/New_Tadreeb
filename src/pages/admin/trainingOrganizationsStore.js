// Shared training-organization registry. Demo mode persists locally so provider
// self-registration and the administration approval screen can be demonstrated
// without a backend. Live mode continues to use the API.
import { api, apiList } from "../../api/client";
import { DEMO_MODE } from "../../api/demoMode";

export const ORGANIZATIONS_STORAGE_KEY = "cis-training-organizations-v1";
export const ORGANIZATIONS_EVENT = "admin-organizations-updated";
const DEMO_ORGANIZATIONS_KEY = "tadreeb-demo-organizations-v1";

let cachedProviders = [];
let hasFetched = false;
let isFetching = false;

const demoSeed = () => [
  {
    id: "1",
    name: "شركة القدس للاتصالات",
    type: "شركة",
    sector: "تقنية المعلومات",
    specializations: ["البرمجيات وقواعد البيانات"],
    location: "غزة",
    city: "غزة",
    address: "",
    students: 5,
    capacity: 5,
    seats: 5,
    status: "approved",
    approvalStatus: "معتمدة",
    phone: "0599000000",
    email: "demo_provider@demo.tadreeb.local",
    supervisor: "مشرف الجهة التجريبية",
    contact_name: "مشرف الجهة التجريبية",
    contact_phone: "0599000000",
    requestDate: "2026/12/01",
    source: "demo-seed",
  },
];

function readDemoOrganizations() {
  if (typeof window === "undefined") return cachedProviders;
  try {
    const stored = localStorage.getItem(DEMO_ORGANIZATIONS_KEY);
    if (stored !== null) {
      const parsed = JSON.parse(stored);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    /* use the demo seed */
  }
  const seeded = demoSeed();
  writeDemoOrganizations(seeded);
  return seeded;
}

function writeDemoOrganizations(rows) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(DEMO_ORGANIZATIONS_KEY, JSON.stringify(rows));
  } catch {
    /* storage unavailable */
  }
  window.dispatchEvent(new Event(ORGANIZATIONS_EVENT));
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
    requestDate: p.requestDate || (p.created_at || "").slice(0, 10).replaceAll("-", "/"),
    source: p.source || "django",
  };
}

export function refreshOrganizations() {
  if (isFetching) return;
  if (DEMO_MODE) {
    cachedProviders = readDemoOrganizations().map(mapProvider);
    hasFetched = true;
    if (typeof window !== "undefined") window.dispatchEvent(new Event(ORGANIZATIONS_EVENT));
    return;
  }
  isFetching = true;
  apiList("/providers/")
    .then((data) => {
      cachedProviders = data.map(mapProvider);
      hasFetched = true;
      window.dispatchEvent(new Event(ORGANIZATIONS_EVENT));
    })
    .catch(() => {})
    .finally(() => {
      isFetching = false;
    });
}

if (typeof window !== "undefined") {
  refreshOrganizations();
  if (DEMO_MODE) {
    window.addEventListener("storage", (event) => {
      if (event.key === DEMO_ORGANIZATIONS_KEY) {
        cachedProviders = readDemoOrganizations().map(mapProvider);
        hasFetched = true;
        window.dispatchEvent(new Event(ORGANIZATIONS_EVENT));
      }
    });
  }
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

function nextLocalId(rows) {
  return String(Math.max(0, ...rows.map((row) => Number(row.id) || 0)) + 1);
}

function normalizeLocalOrganization(data, id) {
  const name = String(data.name || "").trim();
  const email = String(data.email || data.contact_email || "")
    .trim()
    .toLowerCase();
  const status = data.status || "pending";
  const seats = Number(data.capacity ?? data.seats ?? data.students ?? 0);
  return mapProvider({
    ...data,
    id,
    name,
    email,
    contact_email: email,
    type: data.type || data.sector || "تقنية معلومات",
    sector: data.sector || data.type || "تقنية معلومات",
    city: data.city || "غزة",
    address: data.address || data.location || "",
    location: data.location || [data.city, data.address].filter(Boolean).join(" - "),
    supervisor: data.supervisor || data.contact_name || "",
    contact_name: data.contact_name || data.supervisor || "",
    phone: data.phone || data.contact_phone || "",
    contact_phone: data.contact_phone || data.phone || "",
    seats,
    capacity: seats,
    students: seats,
    status,
    approvalStatus: status === "approved" ? "معتمدة" : status === "rejected" ? "مرفوضة" : "بانتظار الاعتماد",
    requestDate: data.requestDate || new Date().toISOString().slice(0, 10).replaceAll("-", "/"),
    source: data.source || "manual",
  });
}

export function createOrganization(data) {
  const name = String(data.name || "").trim();
  if (!name) throw new Error("اسم الجهة مطلوب");

  const email = String(data.email || data.contact_email || "")
    .trim()
    .toLowerCase();
  if (email && findOrganizationByEmail(email)) throw new Error("البريد الإلكتروني مرتبط بجهة تدريب أخرى.");

  if (DEMO_MODE) {
    const rows = readDemoOrganizations();
    const created = normalizeLocalOrganization(data, nextLocalId(rows));
    cachedProviders = [created, ...rows.filter((row) => String(row.id) !== String(created.id)).map(mapProvider)];
    hasFetched = true;
    writeDemoOrganizations(cachedProviders);
    return created;
  }

  const body = {
    name,
    sector: data.sector || data.type || "تقنية معلومات",
    city: data.city || "غزة",
    address: data.address || data.location || "",
    contact_name: data.contact_name || data.supervisor || "المسؤول",
    contact_phone: data.contact_phone || data.phone || "0599000000",
    contact_email: email,
    capacity: Number(data.capacity ?? data.seats ?? data.students ?? 10),
    status: data.status === "approved" ? "approved" : data.status === "rejected" ? "suspended" : "pending",
  };
  return api("/providers/", { method: "POST", body }).then((created) => {
    const mapped = mapProvider({ ...created, ...data, email: created.contact_email || email });
    cachedProviders = [mapped, ...cachedProviders];
    hasFetched = true;
    window.dispatchEvent(new Event(ORGANIZATIONS_EVENT));
    return mapped;
  });
}

export function saveOrganization(org) {
  if (!org || org.id == null || !String(org.name || "").trim()) {
    throw new Error("بيانات جهة التدريب غير صالحة");
  }

  if (DEMO_MODE) {
    const rows = readDemoOrganizations();
    const updated = normalizeLocalOrganization(
      { ...(rows.find((item) => String(item.id) === String(org.id)) || {}), ...org },
      org.id,
    );
    cachedProviders = rows.map((item) => (String(item.id) === String(org.id) ? updated : mapProvider(item)));
    hasFetched = true;
    writeDemoOrganizations(cachedProviders);
    return updated;
  }

  const body = {};
  if (org.name) body.name = org.name;
  if (org.sector || org.type) body.sector = org.sector || org.type;
  if (org.city) body.city = org.city;
  if (org.address || org.location) body.address = org.address || org.location;
  if (org.contact_name || org.supervisor) body.contact_name = org.contact_name || org.supervisor;
  if (org.phone || org.contact_phone) body.contact_phone = org.phone || org.contact_phone;
  if (org.email || org.contact_email) body.contact_email = org.email || org.contact_email;
  if (org.capacity || org.students || org.seats) body.capacity = Number(org.capacity || org.students || org.seats);
  if (org.status)
    body.status = org.status === "approved" ? "approved" : org.status === "rejected" ? "suspended" : "pending";

  return api(`/providers/${org.id}/`, { method: "PATCH", body }).then((updated) => {
    const mapped = mapProvider({ ...org, ...updated });
    cachedProviders = cachedProviders.map((item) => (String(item.id) === String(org.id) ? mapped : item));
    window.dispatchEvent(new Event(ORGANIZATIONS_EVENT));
    return mapped;
  });
}

export function deleteOrganization(id) {
  if (DEMO_MODE) {
    const existing = readDemoOrganizations().find((item) => String(item.id) === String(id));
    const rows = readDemoOrganizations().filter((item) => String(item.id) !== String(id));
    cachedProviders = rows.map(mapProvider);
    hasFetched = true;
    writeDemoOrganizations(cachedProviders);
    // Remove the associated demo login so a deleted organization cannot keep signing in.
    if (typeof window !== "undefined" && existing) {
      try {
        const accountKey = "tadreeb-provider-accounts-v1";
        const accounts = JSON.parse(localStorage.getItem(accountKey) || "[]");
        const email = String(existing.email || existing.contact_email || "")
          .trim()
          .toLowerCase();
        localStorage.setItem(
          accountKey,
          JSON.stringify(
            accounts.filter(
              (account) =>
                String(account.organizationId) !== String(id) &&
                (!email ||
                  String(account.email || "")
                    .trim()
                    .toLowerCase() !== email),
            ),
          ),
        );
        const activeKey = "cis-active-provider-organization-v1";
        if (sessionStorage.getItem(activeKey) === String(id)) sessionStorage.removeItem(activeKey);
      } catch {
        /* keep organization removal successful if an optional demo account key is unavailable */
      }
    }
    return true;
  }
  return api(`/providers/${id}/`, { method: "DELETE" }).then(() => {
    cachedProviders = cachedProviders.filter((item) => String(item.id) !== String(id));
    window.dispatchEvent(new Event(ORGANIZATIONS_EVENT));
    return true;
  });
}

export function restoreOrganization(id) {
  return true;
}

export function findOrganizationByName(name) {
  const normalized = String(name || "").trim();
  return getOrganizations().find((item) => String(item.name || "").trim() === normalized) || null;
}

export function findOrganizationByEmail(email) {
  const normalized = String(email || "")
    .trim()
    .toLowerCase();
  if (!normalized) return null;
  return (
    getOrganizations().find(
      (item) =>
        String(item.email || item.contact_email || "")
          .trim()
          .toLowerCase() === normalized,
    ) || null
  );
}

export function canAcceptOrganization(name, organizationId) {
  const organization = organizationId != null ? getOrganization(organizationId) : findOrganizationByName(name);
  return organization?.status === "approved";
}
