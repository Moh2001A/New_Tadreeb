import { api, apiList } from "../../api/client.js";

const EVENT = "cis-provider-opportunities-updated";

export const statusLabel = { draft: "مسودة", published: "منشورة", closed: "مغلقة" };
export const specialties = [
  "الهيدروليك والنيوماتيك",
  "إلكترونيات صناعية وتحكم",
  "التصميم والمونتاج",
  "تصميم جرافيكي للفضائيات",
  "البرمجيات وقواعد البيانات",
];

let cachedOpportunities = [];
let hasFetched = false;
let isFetching = false;

export function toStoreOpportunity(o) {
  return {
    id: String(o.id),
    numericId: o.id,
    organizationId: String(o.provider || "1"),
    title: o.title,
    specialty: o.specialization_name || "البرمجيات وقواعد البيانات",
    image: o.image || o.image_url || o.imageUrl || "",
    specializationId: o.specialization,
    mode: "حضوري",
    hours: 120,
    capacity: Number(o.seats) || 3,
    freeSeats: o.free_seats,
    applications: 0,
    deadline: o.end_date || "",
    startDate: o.start_date || "",
    endDate: o.end_date || "",
    supervisor: o.provider_name || "م. خالد عودة",
    description: o.description || o.tasks || "",
    requirements:
      typeof o.requirements === "string" ? o.requirements.split(/\r?\n/).filter(Boolean) : o.requirements || [],
    skills: ["العمل الجماعي", "الالتزام"],
    status: o.status === "open" ? "published" : "closed",
    createdAt: o.created_at || new Date().toISOString(),
    applicants: [],
  };
}

export async function refreshOpportunities() {
  if (isFetching) return cachedOpportunities;
  isFetching = true;
  try {
    const list = await apiList("/opportunities/");
    cachedOpportunities = (list || []).map(toStoreOpportunity);
    hasFetched = true;
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event(EVENT));
    }
  } catch {
    // Keep cached
  } finally {
    isFetching = false;
  }
  return cachedOpportunities;
}

if (typeof window !== "undefined") {
  refreshOpportunities();
}

const browser = () => typeof window !== "undefined";

export function getOpportunities() {
  if (!hasFetched && !isFetching) {
    refreshOpportunities();
  }
  return cachedOpportunities;
}

export function subscribeOpportunities(cb) {
  if (!browser()) return () => {};
  window.addEventListener(EVENT, cb);
  return () => {
    window.removeEventListener(EVENT, cb);
  };
}

export function getOpportunity(id) {
  const targetId = String(id ?? "").trim();
  return getOpportunities().find((x) => String(x.id) === targetId) || null;
}

export function getProviderOpportunity(id) {
  const item = getOpportunity(id);
  return item || null;
}

export function getCurrentProviderOpportunities() {
  return getOpportunities();
}

export async function setOpportunityStatus(id, status) {
  const isExisting = id && !String(id).startsWith("opp-");
  if (isExisting) {
    const backendStatus = status === "published" ? "open" : "closed";
    await api(`/opportunities/${id}/`, {
      method: "PATCH",
      body: { status: backendStatus },
    }).catch(() => {});
  }
  await refreshOpportunities();
  return true;
}
