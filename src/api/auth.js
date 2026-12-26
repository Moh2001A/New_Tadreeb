import { clearAccount, getStoredUser, syncAccount } from "./accountSync";
import { endSession, isPasswordRecovery, must, readableError, supabase } from "./supabase";

export const HOME_BY_ROLE = {
  student: "/student/dashboard",
  coordinator: "/admin/dashboard",
  admin: "/admin/dashboard",
  supervisor: "/admin/dashboard",
  provider: "/training-provider/dashboard",
};

export const getCurrentUser = getStoredUser;

/** FR-01: log in with the university ID (students), the employee number (supervisor) or the email (providers). */
export async function login(username, password) {
  const identifier = String(username).trim().toLowerCase();
  const isEmail = identifier.includes("@");
  const wrong = `بيانات الدخول غير صحيحة. تحقق من ${isEmail ? "البريد الإلكتروني" : "الرقم"} وكلمة المرور.`;

  // Accounts are kept by email: a number is exchanged for its email only when the password is right.
  const email = isEmail
    ? identifier
    : await must(supabase.rpc("email_for_login", { p_number: identifier, p_password: password }));
  if (!email) throw new Error(wrong);
  await must(supabase.auth.signInWithPassword({ email, password }), wrong);
  try {
    return await syncAccount({ fresh: true });
  } catch (error) {
    await logout();
    throw error;
  }
}

/** Save the signed-in student's phone or email. */
export async function updateMyContact({ phone, email }) {
  if (phone !== undefined) {
    const { data } = await supabase.auth.getSession();
    await must(supabase.from("profiles").update({ phone }).eq("id", data.session?.user.id));
  }
  if (email !== undefined) {
    const { user } = await must(
      supabase.auth.updateUser({ email }, { emailRedirectTo: `${window.location.origin}/student/profile` }),
    );
    if (user.email !== email)
      throw new Error("أرسلنا رسالة تأكيد إلى بريدك. سيتغير البريد بعد فتح الرابط الموجود فيها.");
  }
  await syncAccount({ fresh: true });
}

/** Change the signed-in account's password. Throws a message; `error.field` names the wrong field. */
export async function changeMyPassword(current, next) {
  const { data } = await supabase.auth.getSession();
  const email = data.session?.user.email;
  if (!email) throw new Error("انتهت الجلسة. سجّل الدخول من جديد.");
  const { error } = await supabase.auth.signInWithPassword({ email, password: current });
  if (error?.code === "invalid_credentials")
    throw Object.assign(new Error("كلمة المرور الحالية غير صحيحة."), { field: "current" });
  if (error) throw readableError(error);
  await must(supabase.auth.updateUser({ password: next }));
}

export function logout() {
  clearAccount();
  return endSession();
}

/** Email a link that opens `resetPath`, where the person chooses a new password. */
export async function requestPasswordReset(email, resetPath) {
  await must(supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}${resetPath}` }));
}

/** Save the new password of someone who opened the link in the email. */
export async function saveNewPassword(password) {
  const { data } = await supabase.auth.getSession();
  if (!data.session || !isPasswordRecovery())
    throw new Error("رابط إعادة التعيين غير صالح أو انتهت مدته. اطلب رابطاً جديداً.");
  await must(supabase.auth.updateUser({ password }));
  logout();
}
