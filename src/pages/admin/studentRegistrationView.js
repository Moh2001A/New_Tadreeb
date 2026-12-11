import { DEMO_MODE, readDemoDb } from "../../api/demoMode";
import { getTokens } from "../../api/client";
import { normalizeStudent } from "../../api/studentsApi";

// This page intentionally bypasses DEMO_MODE: the admin student directory
// must always reflect records returned by the real backend.
const API_URL = (import.meta.env.VITE_API_URL || "http://127.0.0.1:8000/api").replace(/\/+$/, "");

async function liveList(path) {
  const rows = [];
  let next = `${API_URL}${path}`;
  const token = getTokens()?.access;

  while (next) {
    let response;
    try {
      response = await fetch(next, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
    } catch {
      throw new Error("تعذر الاتصال بالخادم. تحقق من اتصال الـ Backend وحاول مرة أخرى.");
    }

    const contentType = response.headers.get("Content-Type") || "";
    const data = contentType.includes("json")
      ? await response.json()
      : await response.text();

    if (!response.ok) {
      const message = typeof data === "string"
        ? data
        : data?.detail || Object.values(data || {}).flat().find(Boolean);
      throw new Error(message || `تعذر تحميل البيانات (HTTP ${response.status}).`);
    }

    if (Array.isArray(data)) return data;
    rows.push(...(Array.isArray(data?.results) ? data.results : []));
    next = data?.next || null;
  }

  return rows;
}

export async function loadStudentRows() {
  // Students are mandatory; if the real endpoint fails, show an error instead
  // of substituting seeded/demo students.
  const db = DEMO_MODE ? readDemoDb() : null;
  const rawStudents = db ? db.students.map(s => ({...s, user_id: s.user_id ?? s.user})) : await liveList("/students/");
  const students = rawStudents.map(normalizeStudent);
  const [apps, evals] = await Promise.allSettled([
    db ? Promise.resolve(db.applications) : liveList("/applications/"),
    db ? Promise.resolve(db.evaluations || []) : liveList("/evaluations/"),
  ]);
  const applications = apps.status === "fulfilled" ? apps.value : [];
  const evaluations = evals.status === "fulfilled" ? evals.value : [];

  return {
    warning: apps.status !== "fulfilled" || evals.status !== "fulfilled",
    rows: students.map((student) => {
      const application = applications
        .filter((item) =>
          String(item.student) === String(student.userId) ||
          String(item.university_id || item.student_university_id || "_") === String(student.id)
        )
        .sort((a, b) => String(b.submitted_at || b.created_at || "").localeCompare(String(a.submitted_at || a.created_at || "")))[0];

      const registered = (
        ["accepted", "assigned", "in_training", "completed", "approved", "certified"].includes(application?.status) &&
        Boolean(application?.placement?.provider_confirmed_at || ["in_training", "completed", "certified"].includes(application?.status))
      ) || ["قيد التدريب", "منتهٍ", "مسجل في جهة"].includes(student.status);
      const pending = !registered && (
        (application && !["rejected", "withdrawn", "draft"].includes(application.status)) ||
        student.status === "بانتظار الاعتماد"
      );

      return {
        ...student,
        application,
        registration: registered ? "registered" : pending ? "pending" : "none",
        organization: application?.placement?.provider_name || application?.organization_name || student.organization || "—",
        course: application?.course_name || student.courseName || "—",
        evaluation: evaluations.find((item) => application && String(item.application) === String(application.id) && item.kind === "provider"),
      };
    }),
  };
}

export const labels = {
  registered: "مسجل في جهة",
  pending: "قيد المراجعة",
  none: "غير مسجل في جهة",
};
export const colors = {
  registered: "bg-[#D1FAE5] text-[#047857]",
  pending: "bg-[#FEF3C7] text-[#A16207]",
  none: "bg-[#F1F5F9] text-[#64748B]",
};
export const buttonClass = "inline-flex min-h-[44px] items-center justify-center rounded-[8px] border border-[#09379A] bg-white px-4 text-[13px] text-[#09379A] transition hover:-translate-y-px hover:bg-[#EFF4FF] hover:shadow-sm motion-reduce:transform-none";
