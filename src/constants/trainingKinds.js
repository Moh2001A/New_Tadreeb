// The two things a student can register in and a provider can publish:
//   "training": field training (فرصة تدريب);  "workshop": an engineering workshop (ورشة).
// Both go through the same steps (publish, apply, accept, evaluate, certificate).
export const kindOf = (item) => (item?.kind === "workshop" ? "workshop" : "training");

const FEMININE = { بدأ: "بدأت", انتهى: "انتهت", اكتمل: "اكتملت" };

/** The same sentence, about a workshop instead of a training opportunity ("الفرصة" → "الورشة"). */
export function workshopText(text) {
  return (
    String(text)
      .replace(/الفرصة التدريبية|فرصة التدريب/g, "الورشة")
      .replace(/فرصة تدريبية|فرصة تدريب/g, "ورشة")
      .replace(/الفرص التدريبية|فرص التدريب/g, "الورشات")
      .replace(/فرص تدريب/g, "ورشات")
      .replace(/فرصة/g, "ورشة")
      .replace(/فرص/g, "ورشات")
      .replace(/طلب تدريب(?= |$)/g, "طلب ورشة")
      .replace(/البرنامج التدريبي/g, "الورشة")
      // The word changes from masculine to feminine, so the verb before it changes too.
      .replace(/(لم )?يبدأ التدريب/g, (_, not) => `${not || ""}تبدأ الورشة`)
      .replace(/(لم )?يبدأ تدريبك/g, (_, not) => `${not || ""}تبدأ ورشتك`)
      .replace(/(بدأ|انتهى|اكتمل) التدريب/g, (_, verb) => `${FEMININE[verb]} الورشة`)
      .replace(/(بدأ|انتهى|اكتمل) تدريبك/g, (_, verb) => `${FEMININE[verb]} ورشتك`)
      .replace(/تدريبك/g, "ورشتك")
      .replace(
        /(موقع|نمط|فترة|مدة|وصف|بدء|بداية|نهاية|انتهاء|إنهاء|إنجاز|نتيجة|تقييم|التقديم على|موعد|معلومات|تواريخ|ساعات|طلب) التدريب/g,
        "$1 الورشة",
      )
  );
}

export const textFor = (kind) => (kind === "workshop" ? workshopText : String);
