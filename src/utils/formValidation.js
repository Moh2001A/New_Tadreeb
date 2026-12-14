// Shared validation rules for the provider forms (registration, profile, supervisors).

// Palestinian mobile numbers: 059XXXXXXX or 056XXXXXXX (10 digits).
export const MOBILE_PATTERN = /^05[69]\d{7}$/;
export const MOBILE_PLACEHOLDER = "059XXXXXXX";
export const MOBILE_HINT = "10 أرقام تبدأ بـ 059 أو 056";

const EMAIL_PATTERN = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}$/;

const ARABIC_DIGITS = {
  "٠": "0",
  "١": "1",
  "٢": "2",
  "٣": "3",
  "٤": "4",
  "٥": "5",
  "٦": "6",
  "٧": "7",
  "٨": "8",
  "٩": "9",
};

/** Keep only digits (Arabic-Indic digits are converted), at most 10. Use it in onChange. */
export function sanitizeMobile(value) {
  return String(value ?? "")
    .replace(/[٠-٩]/g, (digit) => ARABIC_DIGITS[digit])
    .replace(/\D/g, "")
    .slice(0, 10);
}

/** Returns an Arabic error message, or "" when the number is valid. */
export function mobileError(value, { required = true } = {}) {
  const phone = sanitizeMobile(value);
  if (!phone) return required ? "رقم الجوال مطلوب." : "";
  if (!phone.startsWith("05")) return "رقم الجوال يجب أن يبدأ بـ 059 أو 056.";
  if (phone.length >= 3 && !["9", "6"].includes(phone[2])) return "رقم الجوال يجب أن يبدأ بـ 059 أو 056.";
  if (phone.length !== 10) return "رقم الجوال يجب أن يتكوّن من 10 أرقام.";
  return MOBILE_PATTERN.test(phone) ? "" : "يرجى إدخال رقم جوال صحيح.";
}

export function isValidMobile(value) {
  return MOBILE_PATTERN.test(sanitizeMobile(value));
}

/** Returns an Arabic error message, or "" when the email is valid. */
export function emailError(value, { required = true } = {}) {
  const email = String(value ?? "").trim();
  if (!email) return required ? "البريد الإلكتروني مطلوب." : "";
  if (/\s/.test(email)) return "البريد الإلكتروني لا يجب أن يحتوي على مسافات.";
  if (!EMAIL_PATTERN.test(email)) return "صيغة البريد الإلكتروني غير صحيحة (مثال: name@company.ps).";
  return "";
}

export function isValidEmail(value) {
  return !emailError(value);
}
