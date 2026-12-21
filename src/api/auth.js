import { getTokens, setTokens } from "./client";
import { DEMO_USERS } from "./demoMode";
import { getOrganization } from "../pages/admin/trainingOrganizationsStore";
import {
  clearActiveProviderOrganization,
  findRegisteredProviderAccount,
  setActiveProviderOrganization,
} from "../services/providerOrganization";
import { isRecord, readJson, removeKey, writeJson } from "../services/storage";
import { approvedStudentUser, changeStudentContact, findStudentRegistration } from "../services/studentRegistrations";

const USER_KEY = "tadreeb-user-v1";

export const HOME_BY_ROLE = {
  student: "/student/dashboard",
  coordinator: "/admin/dashboard",
  admin: "/admin/dashboard",
  supervisor: "/admin/dashboard",
  provider: "/training-provider/dashboard",
};

export function getCurrentUser() {
  return getTokens()?.demo ? readJson(USER_KEY, null, { accept: isRecord }) : null;
}

/** FR-01: log in with the university ID (students), the employee number (supervisor) or the email (providers). */
export async function login(username, password) {
  const identifier = String(username).trim().toLowerCase();
  const demoAccount = DEMO_USERS.find(
    (user) =>
      [user.username, user.email, user.university_id]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase() === identifier) && user.password === password,
  );

  if (demoAccount) {
    const { password: _password, ...user } = demoAccount;
    setTokens({ demo: true, access: `demo-${user.role}-${user.id}` });
    writeJson(USER_KEY, user);
    if (user.role === "provider") setActiveProviderOrganization("1");
    return user;
  }

  // A student who registered through the form: allowed in only after the supervisor approves.
  const studentRegistration = findStudentRegistration(identifier, password);
  if (studentRegistration) {
    if (studentRegistration.status === "pending") {
      throw new Error("طلب تسجيلك قيد المراجعة عند المشرف الأكاديمي. ستتمكن من الدخول بعد قبول الطلب.");
    }
    if (studentRegistration.status === "rejected") {
      throw new Error(
        `تم رفض طلب تسجيلك. ${studentRegistration.reviewNote || "يرجى التواصل مع إدارة التدريب الميداني."}`,
      );
    }
    const studentUser = approvedStudentUser(studentRegistration);
    if (studentUser) {
      setTokens({ demo: true, access: `demo-student-${studentUser.id}` });
      writeJson(USER_KEY, studentUser);
      return studentUser;
    }
  }

  const registeredAccount = findRegisteredProviderAccount(identifier);
  if (!registeredAccount || registeredAccount.password !== password) {
    throw new Error(
      `بيانات الدخول غير صحيحة. تحقق من ${identifier.includes("@") ? "البريد الإلكتروني" : "الرقم الجامعي"} وكلمة المرور.`,
    );
  }

  const organization = getOrganization(registeredAccount.organizationId);
  if (!organization) throw new Error("تعذر العثور على بيانات جهة التدريب المرتبطة بهذا الحساب.");
  if (organization.status === "rejected") {
    throw new Error(
      `تم رفض طلب اعتماد الجهة. ${organization.reviewNote || organization.rejection_reason || "يرجى التواصل مع إدارة التدريب الميداني."}`,
    );
  }
  if (organization.status !== "approved") {
    throw new Error("طلب تسجيل الجهة قيد المراجعة. ستتمكن من الدخول بعد اعتماد الطلب من الإدارة.");
  }

  const user = {
    id: `provider-${organization.id}`,
    username: registeredAccount.email,
    email: registeredAccount.email,
    full_name: organization.name,
    role: "provider",
    organization_id: organization.id,
    is_active: true,
  };
  setTokens({ demo: true, access: `demo-provider-${organization.id}` });
  writeJson(USER_KEY, user);
  setActiveProviderOrganization(organization.id);
  return user;
}

/** Save the signed-in student's phone or email, in the account and in the open session. */
export function updateMyContact(contact) {
  const user = getCurrentUser();
  changeStudentContact(user?.id, contact);
  writeJson(USER_KEY, { ...user, ...contact });
}

export function logout() {
  setTokens(null);
  clearActiveProviderOrganization();
  removeKey(USER_KEY);
  removeKey(USER_KEY, { session: true });
}

export function requestPasswordReset(email) {
  return Promise.resolve({ detail: "هذه وظيفة تجريبية؛ لم يتم إرسال بريد إلكتروني فعلي." });
}
