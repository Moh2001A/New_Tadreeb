// Short pop-up notices (toasts) for the whole portal. Any page or store can call toast();
// the <Toaster /> mounted once in App shows them in the corner and hides them after a while.
//
//   toast({ title: "تم حذف الرسالة", tone: "success", action: { label: "تراجع", onClick: undo } });
//   toast({ title: "رسالة جديدة من …", message: "…", tone: "message", to: "/student/messages?c=…" });

export const TOAST_EVENT = "tadreeb-toast";

let nextId = 1;

/**
 * Show a toast. Returns its id (for dismissToast).
 * tone: "success" | "error" | "info" | "message". `to` makes the toast open that page when clicked.
 * `action` adds one button ({ label, onClick }). duration in ms; errors stay a little longer.
 */
export function toast({ title, message = "", tone = "info", to = "", action = null, duration } = {}) {
  if (typeof window === "undefined" || !title) return 0;
  const id = nextId++;
  const detail = { id, title, message, tone, to, action, duration: duration ?? (tone === "error" ? 6500 : 4500) };
  window.dispatchEvent(new CustomEvent(TOAST_EVENT, { detail }));
  return id;
}

export function dismissToast(id) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(TOAST_EVENT, { detail: { id, dismiss: true } }));
}
