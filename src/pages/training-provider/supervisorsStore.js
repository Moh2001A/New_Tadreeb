import { refreshAfterSaving } from "../../api/accountSync";
import { readDemoDb } from "../../api/demoMode";
import { must, supabase } from "../../api/supabase";
import { getActiveProviderOrganizationId } from "../../services/providerOrganization.js";
import { canonicalSpecialty, PROVIDER_SPECIALTIES, sameSpecialty } from "../../constants/providerSpecialties.js";
import { emailError, mobileError, sanitizeMobile } from "../../utils/formValidation.js";
import { isList, readJson, replaceJson } from "../../services/storage";

const KEY = "cis-provider-supervisors-v1";
const EVENT = "cis-provider-supervisors-updated";
// The code of the database service for a column that the table does not have.
const UNKNOWN_COLUMN = "PGRST204";
const hasWindow = () => typeof window !== "undefined";
const getAllSupervisors = () => readJson(KEY, [], { accept: isList });

/** Replace this browser's copy with the database's rows (api/accountSync.js). */
export const setSupervisors = (rows) => replaceJson(KEY, rows, { events: [EVENT] });

// A copy this browser saved earlier has `department` only.
export const specialtiesOf = (supervisor) =>
  supervisor.specialties || [supervisor.department].filter(Boolean).map(canonicalSpecialty);

export function getSupervisors() {
  const active = String(getActiveProviderOrganizationId());
  return getAllSupervisors().filter((row) => String(row.organizationId ?? "1") === active);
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
/** Supervisors of the current organization who cover this specialty. */
export function getSupervisorsForSpecialty(specialty) {
  if (!specialty) return [];
  return getSupervisors().filter((s) => specialtiesOf(s).some((item) => sameSpecialty(item, specialty)));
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

export function validateSupervisor(data, existingId = null) {
  const errors = {};
  ["name", "title"].forEach((k) => {
    if (!String(data[k] ?? "").trim()) errors[k] = "هذا الحقل مطلوب";
  });
  if (!errors.name && String(data.name).trim().length < 3) errors.name = "أدخل الاسم الكامل (3 أحرف على الأقل)";
  if (!data.specialties?.length || !data.specialties.every((item) => PROVIDER_SPECIALTIES.includes(item)))
    errors.specialties = "اختر التخصص من القائمة";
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
  return errors;
}
const isLinkedTo = (supervisor, id, name) => (id ? String(id) === String(supervisor.id) : name === supervisor.name);

/** Why a supervisor cannot be deleted now (current students or published opportunities), or "". */
export function supervisorDeleteProblem(supervisor) {
  const students = currentTrainees().filter((t) => isLinkedTo(supervisor, t.supervisorId, t.supervisor)).length;
  if (students) return `لا يمكن حذف المشرف الآن: عدد الطلاب المسندين إليه حالياً ${students}. احذفه بعد انتهاء تدريبهم.`;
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

export async function deleteSupervisor(id) {
  const supervisor = getSupervisorById(id);
  if (!supervisor) return { ok: false, message: "المشرف غير موجود" };
  const problem = supervisorDeleteProblem(supervisor);
  if (problem) return { ok: false, message: problem };
  return commit(supabase.from("field_supervisors").delete().eq("id", id));
}

export async function saveSupervisor(data, existingId = null) {
  const errors = validateSupervisor(data, existingId);
  if (Object.keys(errors).length) return { ok: false, errors };
  const row = {
    name: data.name.trim(),
    title: data.title.trim(),
    specialization: data.specialties[0],
    specializations: data.specialties,
    email: data.email.trim().toLowerCase(),
    phone: sanitizeMobile(data.phone),
  };
  const send = (values) => {
    const table = supabase.from("field_supervisors");
    return commit(
      existingId
        ? table.update(values).eq("id", existingId)
        : table.insert({ ...values, organization_id: Number(getActiveProviderOrganizationId()) }),
    );
  };
  const result = await send(row);
  if (result.code !== UNKNOWN_COLUMN) return result;
  // The database has not had 14_supervisor_specialties.sql yet: it keeps one specialty only.
  if (row.specializations.length > 1)
    return { ok: false, message: "اختيار أكثر من تخصص غير مفعّل بعد. اختر تخصصاً واحداً حالياً." };
  delete row.specializations;
  return send(row);
}

async function commit(change) {
  try {
    await must(change);
  } catch (error) {
    return { ok: false, message: error.message, code: error.code };
  }
  await refreshAfterSaving();
  return { ok: true };
}
