import { readDemoDb } from "../../api/demoMode";
import { getCurrentProviderOpportunities } from "./opportunitiesStore.js";
import { getActiveProviderOrganizationId } from "../../services/providerOrganization.js";
import { canonicalSpecialty, PROVIDER_SPECIALTIES, sameSpecialty } from "../../constants/providerSpecialties.js";
import { emailError, mobileError, sanitizeMobile } from "../../utils/formValidation.js";
import { STORAGE_FULL_MESSAGE, isList, readJson, writeJson } from "../../services/storage";

const KEY = "cis-provider-supervisors-v1";
const EVENT = "cis-provider-supervisors-updated";
export const initialSupervisors = [
  {
    id: "sup-ahmad",
    organizationId: "1",
    name: "أحمد شحادة",
    title: "رئيس قسم الدعم الفني",
    department: "التصميم الجرافيكي للفضائيات",
    status: "active",
    capacity: 4,
    email: "ahmad@alquds-tel.ps",
    phone: "0599444555",
  },
  {
    id: "sup-khaled",
    organizationId: "1",
    name: "خالد عودة",
    title: "مسؤول التدريب",
    department: "البرمجيات وقواعد البيانات",
    status: "active",
    capacity: 6,
    email: "khaled@alquds-tel.ps",
    phone: "0599000111",
  },
  {
    id: "sup-rana",
    organizationId: "1",
    name: "رنا الحلو",
    title: "مسؤولة تحليل البيانات",
    department: "الهيدروليك والنيوماتك",
    status: "inactive",
    capacity: 8,
    email: "rana@alquds-tel.ps",
    phone: "0599222333",
  },
];
const hasWindow = () => typeof window !== "undefined";
// Older records may spell a specialty differently; always expose the canonical name.
const normalizeRow = (row) => ({ ...row, department: canonicalSpecialty(row.department) });
function readAllSupervisors() {
  return readJson(KEY, null, { accept: isList }) || initialSupervisors.map((x) => ({ ...x }));
}
function getAllSupervisors() {
  return readAllSupervisors().map(normalizeRow);
}
export function getSupervisors() {
  const active = String(getActiveProviderOrganizationId());
  return getAllSupervisors().filter((row) => String(row.organizationId ?? "1") === active);
}
function commit(rows) {
  return writeJson(KEY, rows, { events: [EVENT] }) ? { ok: true } : { ok: false, message: STORAGE_FULL_MESSAGE };
}
export function subscribeSupervisors(fn) {
  if (!hasWindow()) return () => {};
  const storage = (e) => {
    if (e.key === KEY) fn();
  };
  window.addEventListener(EVENT, fn);
  window.addEventListener("storage", storage);
  return () => {
    window.removeEventListener(EVENT, fn);
    window.removeEventListener("storage", storage);
  };
}
/** Active supervisors of the current organization who cover this specialty. */
export function getSupervisorsForSpecialty(specialty) {
  if (!specialty) return [];
  return getSupervisors().filter((s) => s.status !== "inactive" && sameSpecialty(s.department, specialty));
}
export function getSupervisorById(id) {
  if (!id) return null;
  return getAllSupervisors().find((s) => String(s.id) === String(id)) || null;
}
// Students accepted by this organization. A student is assigned automatically to the
// field supervisor of the opportunity they were accepted into.
export function currentTrainees() {
  const db = readDemoDb();
  return db.applications.flatMap((a) => {
    const o = db.opportunities.find(
      (x) => String(x.id) === String(a.placement?.opportunity ?? a.preferences?.[0]?.opportunity ?? a.opportunity),
    );
    if (
      String(o?.provider ?? a.placement?.provider ?? a.provider) !== String(getActiveProviderOrganizationId()) ||
      !(a.providerDecision === "accepted" || a.status === "in_training") ||
      a.status === "completed"
    )
      return [];
    const s = db.students.find((x) => String(x.user) === String(a.student));
    return [
      {
        id: a.id,
        name: a.student_name || s?.full_name || "طالب",
        opportunity: o?.title || a.placement?.opportunity_title,
        supervisor: a.supervisor_name || o?.supervisor_name || "",
        supervisorId: a.fieldSupervisorId || o?.supervisor_id || "",
        status: a.status === "in_training" ? "active" : "accepted",
      },
    ];
  });
}

export function superviseesFor(supervisor) {
  return currentTrainees().filter((t) => t.supervisor === supervisor.name);
}
export function vacanciesFor(supervisor) {
  return getCurrentProviderOpportunities().filter((o) => o.supervisor === supervisor.name);
}
export function supervisorWorkload(supervisor) {
  const trainees = superviseesFor(supervisor).filter((t) => t.status !== "completed");
  return {
    trainees,
    opportunities: vacanciesFor(supervisor),
    count: trainees.length,
    capacity: Number(supervisor.capacity) || 0,
  };
}
export function validateSupervisor(data, existingId = null) {
  const errors = {};
  ["name", "title", "department"].forEach((k) => {
    if (!String(data[k] ?? "").trim()) errors[k] = "هذا الحقل مطلوب";
  });
  if (!errors.name && String(data.name).trim().length < 3) errors.name = "أدخل الاسم الكامل (3 أحرف على الأقل)";
  if (!errors.department && !PROVIDER_SPECIALTIES.some((item) => sameSpecialty(item, data.department)))
    errors.department = "اختر التخصص من القائمة";
  const emailProblem = emailError(data.email);
  if (emailProblem) errors.email = emailProblem;
  const phoneProblem = mobileError(data.phone);
  if (phoneProblem) errors.phone = phoneProblem;
  if (!Number.isInteger(Number(data.capacity)) || Number(data.capacity) < 1)
    errors.capacity = "أدخل حدًا أقصى صحيحًا لا يقل عن 1";
  const other = getSupervisors().filter((s) => s.id !== existingId);
  if (!errors.email && other.some((s) => s.email.toLowerCase() === data.email.trim().toLowerCase()))
    errors.email = "البريد الإلكتروني مستخدم لمشرف آخر";
  if (!errors.phone && other.some((s) => sanitizeMobile(s.phone) === sanitizeMobile(data.phone)))
    errors.phone = "رقم الجوال مستخدم لمشرف آخر";
  if (existingId) {
    const current = getSupervisors().find((s) => s.id === existingId);
    if (current) {
      const attached = supervisorWorkload(current);
      if (Number(data.capacity) < attached.count)
        errors.capacity = `الحد الأدنى ${attached.count} لوجود متدربين حاليين`;
      if (current.name !== data.name.trim() && (attached.count > 0 || attached.opportunities.length > 0))
        errors.name = "لا يمكن تغيير اسم مشرف مرتبط بفرص أو متدربين قبل ربط المعرّفات الدائمة";
    }
  }
  return errors;
}
const isLinkedTo = (supervisor, id, name) => (id ? String(id) === String(supervisor.id) : name === supervisor.name);

/** Why a supervisor cannot be deleted now (current students or published opportunities), or "". */
export function supervisorDeleteProblem(supervisor) {
  const students = currentTrainees().filter((t) => isLinkedTo(supervisor, t.supervisorId, t.supervisor)).length;
  if (students)
    return `لا يمكن حذف المشرف الآن: عدد الطلاب المسندين إليه حالياً ${students}. احذفه بعد انتهاء تدريبهم، أو غيّر حالته إلى «غير نشط» حتى لا يُسند إليه طلاب جدد.`;
  const active = String(getActiveProviderOrganizationId());
  const titles = readDemoDb()
    .opportunities.filter(
      (o) =>
        String(o.provider) === active &&
        ["published", "open"].includes(o.status) &&
        isLinkedTo(supervisor, o.supervisor_id, o.supervisor_name),
    )
    .map((o) => `«${o.title}»`);
  return titles.length ? `المشرف محدد في: ${titles.join("، ")}. اختر مشرفاً آخر لها أو أغلق التقديم عليها أولاً.` : "";
}

export function deleteSupervisor(id) {
  const supervisor = getSupervisors().find((s) => s.id === id);
  if (!supervisor) return { ok: false, message: "المشرف غير موجود" };
  const problem = supervisorDeleteProblem(supervisor);
  if (problem) return { ok: false, message: problem };
  return commit(getAllSupervisors().filter((s) => s.id !== id));
}
export function saveSupervisor(data, existingId = null) {
  const errors = validateSupervisor(data, existingId);
  if (Object.keys(errors).length) return { ok: false, errors };
  const allRows = getAllSupervisors();
  const rows = getSupervisors();
  if (existingId && !rows.some((s) => s.id === existingId)) return { ok: false, message: "المشرف غير موجود" };
  const record = {
    id: existingId || `sup-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    organizationId: String(getActiveProviderOrganizationId()),
    name: data.name.trim(),
    title: data.title.trim(),
    department: canonicalSpecialty(data.department),
    capacity: Number(data.capacity),
    status: data.status === "inactive" ? "inactive" : "active",
    email: data.email.trim().toLowerCase(),
    phone: sanitizeMobile(data.phone),
  };
  return commit(existingId ? allRows.map((s) => (s.id === existingId ? record : s)) : [...allRows, record]);
}
