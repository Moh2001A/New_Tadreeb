// The organization's opportunities and students, in the shapes the provider's dashboard uses.
import { readDemoDb } from "./demoMode";
import { kindOf } from "../constants/trainingKinds";
import { getActiveProviderOrganizationId } from "../services/providerOrganization";
import { evaluationPassed, localDate, localToday } from "../services/trainingEvaluation";

// Same lifecycle as the provider's students page: new → accepted → active → completed (or rejected).
export function trainingStage(a) {
  if (["completed", "certified"].includes(a.status)) return "completed";
  if (["rejected", "withdrawn"].includes(a.status) || a.providerDecision === "rejected") return "rejected";
  const accepted =
    a.providerDecision === "accepted" ||
    ["accepted", "assigned", "approved", "in_training"].includes(a.status) ||
    Boolean(a.placement?.provider_confirmed_at);
  if (
    a.status === "in_training" ||
    (accepted && a.placement?.start_date && String(a.placement.start_date) <= localToday())
  )
    return "active";
  return accepted ? "accepted" : "new";
}

const ACCEPTED = ["in_training", "completed", "approved", "certified"];

function toRequest(a) {
  const placement = a.placement;
  const status =
    a.providerDecision === "accepted" || ACCEPTED.includes(a.status)
      ? "accepted"
      : ["rejected", "withdrawn"].includes(a.status)
        ? "rejected"
        : "pending";
  return {
    id: String(a.id),
    applicationId: a.id,
    name: a.student_name,
    studentId: a.student_university_id,
    major: a.specialization_name || "—",
    opportunityId: String(placement?.opportunity ?? a.preferences?.[0]?.opportunity ?? ""),
    opportunityTitle: placement?.opportunity_title || "",
    status,
    stage: trainingStage(a),
    passed: evaluationPassed(a.evaluation),
    backendStatus: a.status,
    statusDisplay: a.status_display,
    date: localDate(a.submitted_at),
    phone: "—",
    gpa: null,
    reason: a.status_reason || "",
    supervisor: a.supervisor_name || "",
    startDate: placement?.start_date || "",
    endDate: placement?.end_date || "",
    rejectionReason: a.status_reason || "",
  };
}

function toOpportunity(o) {
  return {
    id: String(o.id),
    kind: kindOf(o),
    organizationId: String(o.provider),
    title: o.title,
    specialty: o.specialization_name,
    specialization: o.specialization,
    mode: "حضوري",
    hours: 0,
    capacity: o.seats,
    freeSeats: o.free_seats,
    applications: o.seats - o.free_seats,
    deadline: "",
    startDate: o.start_date || "",
    endDate: o.end_date || "",
    supervisor: "",
    location: o.location,
    description: o.description || o.tasks || "",
    requirements: o.requirements ? o.requirements.split(/\r?\n/).filter(Boolean) : [],
    skills: [],
    status: ["open", "published"].includes(o.status) ? "published" : o.status === "draft" ? "draft" : "closed",
    createdAt: o.created_at,
    applicants: [],
  };
}

const myOpportunities = () =>
  readDemoDb().opportunities.filter((o) => String(o.provider) === String(getActiveProviderOrganizationId()));

export const getOpportunities = () => myOpportunities().map(toOpportunity);

/** The students who applied to this organization; one who withdrew is gone. */
export function getProviderApplications() {
  const provider = String(getActiveProviderOrganizationId());
  return readDemoDb()
    .applications.filter((a) => a.status !== "withdrawn" && a.preferences[0].provider === provider)
    .map(toRequest);
}

export function subscribeProviderData(callback) {
  window.addEventListener("tadreeb-demo-data-changed", callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener("tadreeb-demo-data-changed", callback);
    window.removeEventListener("storage", callback);
  };
}
