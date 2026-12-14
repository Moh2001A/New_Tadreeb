import { api, getTokens, setTokens } from "./client";
import { DEMO_MODE, DEMO_USERS } from "./demoMode";
import { getOrganization } from "../pages/admin/trainingOrganizationsStore";
import {
  clearActiveProviderOrganization,
  findRegisteredProviderAccount,
  setActiveProviderOrganization,
} from "../services/providerOrganization";

const USER_KEY = "tadreeb-user-v1";

export const HOME_BY_ROLE = {
  student: "/student/dashboard",
  coordinator: "/admin/dashboard",
  admin: "/admin/dashboard",
  supervisor: "/admin/dashboard",
  provider: "/training-provider/dashboard",
};

export function getCurrentUser() {
  if (DEMO_MODE) {
    try {
      return getTokens()?.demo ? JSON.parse(localStorage.getItem(USER_KEY) || "null") : null;
    } catch {
      return null;
    }
  }
  if (!getTokens()?.access) return null;
  try {
    return JSON.parse(localStorage.getItem(USER_KEY) || "null");
  } catch {
    return null;
  }
}

/** FR-01: log in with the university ID / username or the email. */
export async function login(username, password) {
  if (DEMO_MODE) {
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
      try {
        localStorage.setItem(USER_KEY, JSON.stringify(user));
      } catch {
        /* storage unavailable */
      }
      if (user.role === "provider") setActiveProviderOrganization("1");
      return user;
    }

    const registeredAccount = findRegisteredProviderAccount(identifier);
    if (!registeredAccount || registeredAccount.password !== password) {
      throw new Error("بيانات الدخول غير صحيحة. تحقق من البريد الإلكتروني وكلمة المرور.");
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
    try {
      localStorage.setItem(USER_KEY, JSON.stringify(user));
    } catch {
      /* storage unavailable */
    }
    setActiveProviderOrganization(organization.id);
    return user;
  }

  const tokens = await api("/auth/login/", {
    method: "POST",
    body: { username: String(username).trim(), password },
    auth: false,
  });
  setTokens(tokens);
  const user = await api("/auth/me/");
  try {
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  } catch {
    /* storage unavailable */
  }
  return user;
}

export function logout() {
  setTokens(null);
  clearActiveProviderOrganization();
  try {
    localStorage.removeItem(USER_KEY);
    sessionStorage.removeItem(USER_KEY);
  } catch {
    /* Nothing to clear. */
  }
}

export function requestPasswordReset(email) {
  if (DEMO_MODE) return Promise.resolve({ detail: "هذه وظيفة تجريبية؛ لم يتم إرسال بريد إلكتروني فعلي." });
  return api("/auth/password-reset/", { method: "POST", body: { email }, auth: false });
}

export function confirmPasswordReset(uid, token, newPassword) {
  if (DEMO_MODE) return Promise.resolve({ detail: "تم تنفيذ العملية بشكل تجريبي." });
  return api("/auth/password-reset/confirm/", {
    method: "POST",
    body: { uid, token, new_password: newPassword },
    auth: false,
  });
}
