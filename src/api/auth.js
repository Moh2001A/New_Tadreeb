import { api, getTokens, setTokens } from "./client";
import { DEMO_MODE, DEMO_USERS } from "./demoMode";

const USER_KEY = "tadreeb-user-v1";

// Where each role lands after logging in.
export const HOME_BY_ROLE = {
  student: "/student/dashboard",
  coordinator: "/admin/dashboard",
  admin: "/admin/dashboard",
  supervisor: "/admin/dashboard",
  provider: "/training-provider/dashboard",
};

export function getCurrentUser() {
  if (DEMO_MODE) {
    try { return getTokens()?.demo ? JSON.parse(localStorage.getItem(USER_KEY) || "null") : null; } catch { return null; }
  }
  if (!getTokens()?.access) return null;
  try {
    return JSON.parse(localStorage.getItem(USER_KEY) || "null");
  } catch {
    return null;
  }
}

/** FR-01: log in with the university ID / username or the email. Returns {id, username, full_name, role}. */
export async function login(username, password) {
  if (DEMO_MODE) {
    const identifier = String(username).trim().toLowerCase();
    const account = DEMO_USERS.find(user =>
      [user.username, user.email, user.university_id].filter(Boolean).some(value => String(value).toLowerCase() === identifier)
      && user.password === password
    );
    if (!account) throw new Error("بيانات الدخول غير صحيحة. استخدم أحد الحسابات التجريبية.");
    const { password: _password, ...user } = account;
    setTokens({ demo: true, access: `demo-${user.role}-${user.id}` });
    try { localStorage.setItem(USER_KEY, JSON.stringify(user)); } catch { /* storage unavailable */ }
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
    // Storage blocked: fine for this tab.
  }
  return user;
}

export function logout() {
  setTokens(null);
  try {
    localStorage.removeItem(USER_KEY);
  } catch {
    // Nothing to clear.
  }
}

/** FR-02: send the reset link. The answer is the same whether or not the email exists. */
export function requestPasswordReset(email) {
  if (DEMO_MODE) return Promise.resolve({ detail: "هذه وظيفة تجريبية؛ لم يتم إرسال بريد إلكتروني." });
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
