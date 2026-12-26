// The connection to the portal's Supabase project (accounts, tables, files).
// The address and this key are public by design: the database rules decide what each account may see.
import { createClient } from "@supabase/supabase-js";
import { readText, removeKey, removeKeysStarting, writeText } from "../services/storage";

const url = import.meta.env.VITE_SUPABASE_URL || "https://cbaruckfirypgihcmkyx.supabase.co";
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || "sb_publishable_-k3hT9TymrKNBxnceJPfhA_9IGCIcS5";

export const supabase = createClient(url, key);

// Opening the link of a "forgot password" email signs the person in only to choose a new password.
const RECOVERY_KEY = "tadreeb-password-recovery";
supabase.auth.onAuthStateChange((event) => {
  if (event === "PASSWORD_RECOVERY") writeText(RECOVERY_KEY, "1", { session: true });
  if (event === "SIGNED_OUT") removeKey(RECOVERY_KEY, { session: true });
});
export const isPasswordRecovery = () => readText(RECOVERY_KEY, { session: true }) === "1";

const MESSAGES = {
  weak_password: "كلمة المرور ضعيفة. استخدم 8 أحرف على الأقل.",
  same_password: "اختر كلمة مرور مختلفة عن الحالية.",
  email_not_confirmed: "لم يتم تأكيد بريدك بعد. افتح رسالة التأكيد التي وصلتك ثم حاول مرة أخرى.",
  email_exists: "هذا البريد الإلكتروني مستخدم في حساب آخر.",
  user_already_exists: "هذا البريد الإلكتروني مستخدم في حساب آخر.",
  email_address_invalid: "يرجى إدخال بريد إلكتروني صحيح.",
  email_address_not_authorized: "خدمة إرسال البريد غير مفعّلة بعد. تواصل مع إدارة التدريب الميداني.",
  over_email_send_rate_limit: "تم إرسال رسائل كثيرة. حاول مرة أخرى بعد قليل.",
  over_request_rate_limit: "محاولات كثيرة. حاول مرة أخرى بعد قليل.",
};
const OFFLINE = "تعذر الاتصال بالخادم. تحقق من الإنترنت ثم حاول مرة أخرى.";

/** An error to show to the person: the database's own Arabic messages, or a clear general one. */
export function readableError(error, fallback = "تعذر تنفيذ العملية. حاول مرة أخرى.") {
  const text = String(error?.message || "");
  let message = MESSAGES[error?.code] || fallback;
  if (/[\u0600-\u06FF]/.test(text)) message = text;
  else if (/fetch|network/i.test(text) || error?.name === "AuthRetryableFetchError") message = OFFLINE;
  return Object.assign(new Error(message), { code: error?.code });
}

/** The data of a Supabase answer; throws a readable message when it failed. */
export async function must(request, fallback) {
  const { data, error } = await request;
  if (error) throw readableError(error, fallback);
  return data;
}

/** Ends the session on this device only, even offline: university computers are shared. */
export async function endSession() {
  await supabase.auth.signOut({ scope: "local" }).catch(() => {});
  removeKeysStarting("sb-");
}

/** Uploads a picture given as a data URL into the account's own folder and returns its path. */
export async function uploadPicture(bucket, name, dataUrl) {
  const { data } = await supabase.auth.getSession();
  const owner = data.session?.user.id;
  if (!owner) throw new Error("انتهت الجلسة. سجّل الدخول من جديد.");
  const blob = await (await fetch(dataUrl)).blob();
  const path = `${owner}/${name}-${Date.now()}.${blob.type.split("/")[1] === "png" ? "png" : "jpg"}`;
  await must(supabase.storage.from(bucket).upload(path, blob, { contentType: blob.type }), "تعذر رفع الصورة.");
  return path;
}

/** Removes a replaced picture. A leftover file is harmless, so a failure is ignored. */
export const removePicture = (bucket, path) =>
  path
    ? supabase.storage
        .from(bucket)
        .remove([path])
        .catch(() => {})
    : undefined;
