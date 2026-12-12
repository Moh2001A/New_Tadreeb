// Periodic progress the training provider records for a student in training:
// hours completed in a period (a week, a month, or any span) with an optional rating and note.
// The total of these hours is the student's "completed hours".

export const PERFORMANCE_RATINGS = ["ممتاز", "جيد جداً", "جيد", "مقبول", "ضعيف"];

export function progressUpdates(application) {
  return Array.isArray(application?.progress_updates) ? application.progress_updates : [];
}

export function recordedHours(application) {
  return progressUpdates(application).reduce((sum, item) => sum + (Number(item.hours) || 0), 0);
}

/** Suggested label for the next update, e.g. "الأسبوع 3". */
export function nextPeriodLabel(application, unit = "week") {
  const count = progressUpdates(application).filter((item) => item.unit === unit).length + 1;
  return unit === "month" ? `الشهر ${count}` : unit === "week" ? `الأسبوع ${count}` : `تحديث ${progressUpdates(application).length + 1}`;
}
