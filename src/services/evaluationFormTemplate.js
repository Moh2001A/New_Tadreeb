// The college's paper "استمارة تقييم الطالب المتدرب": 20 criteria rated 1–5 (total out of 100)
// plus the provider's hiring recommendation. Filled, signed and stamped by the training provider.

const OFFICE_CRITERIA = [
  "الالتزام بالدوام ومواعيد الحضور والانصراف",
  "التفاعل مع أعضاء المؤسسة",
  "احترام تعليمات المؤسسة",
  "الرغبة في العمل",
  "الاهتمام وتحمل المسؤولية أثناء العمل",
  "الإلمام بمصطلحات ومفاهيم التخصص",
  "التمكن من مفاهيم التخصص",
  "القدرة على إدخال المعلومات بشكل سليم",
  "التعامل مع برامج الكمبيوتر المتعددة",
  "استخدام جهاز الحاسوب في الطباعة",
  "إخراج الطباعة",
  "استعمال الأجهزة المكتبية",
  "تنظيم أدوات المكتب",
  "العمل حسب الأولوية والأهمية",
  "التعامل مع الدوائر الأخرى",
  "معالجة الصادر والوارد",
  "القدرة على الفهرسة واستخراج المعلومات",
  "السرعة في إنجاز المهام",
  "التعامل مع المراجعين",
  "توظيف المعلومات النظرية أثناء القيام بالمهام العملية",
];

const WORKSHOP_CRITERIA = [
  "الالتزام بالحضور والانضباط داخل الورشة",
  "الالتزام بارتداء أدوات السلامة المهنية",
  "معرفة أدوات الورشة واستخدامها بشكل صحيح",
  "التكيف مع المواقف غير المتوقعة في الورشة",
  "الاهتمام وتحمل المسؤولية أثناء العمل",
  "الإلمام بمصطلحات ومفاهيم التخصص",
  "التمكن من مفاهيم التخصص",
  "قراءة المخططات والرموز الكهربائية والإلكترونية",
  "استخدام أجهزة القياس والاختبار بشكل صحيح",
  "تطبيق إجراءات التشغيل والفحص والتشخيص",
  "جودة التنفيذ والنظافة والترتيب أثناء العمل",
  "العمل الجماعي وتحمل المسؤولية",
  "التقرير العملي أو تسليم المهمة في الوقت المحدد",
  "العمل حسب الأولوية والأهمية",
  "تشخيص الأعطال وإيجاد الحلول المناسبة",
  "دقة التنفيذ ومطابقة المواصفات الفنية",
  "تحليل المشكلة وتحديد سببها بمنهجية",
  "السرعة في إنجاز المهام",
  "التعاون مع الزملاء والعمل ضمن الفريق",
  "الرغبة في العمل",
];

// The college's official PDF forms, placed in public/forms/. Each one carries the diploma name
// printed on it, so it is used only for that diploma; other specialties get the generated copy.
const OFFICIAL_FORMS = {
  COMP1001: "استمارة تقييم طلاب برمجيات.pdf",
  CRTL2013: "استمارة تقييم الطالب المتدرب-ورشة هندسية.pdf",
};

export function officialFormUrl(plan) {
  const file = (plan?.codes || []).map((code) => OFFICIAL_FORMS[code]).find(Boolean);
  return file ? `/forms/${encodeURIComponent(file)}` : "";
}

export const HIRING_OPTIONS = [
  ["agree", "أوافق"],
  ["reserve", "أتحفظ"],
  ["refuse", "أرفض"],
];

const esc = (value) =>
  String(value ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

/** A printable HTML copy of the official form, pre-filled with the student's data. */
export function buildEvaluationFormHtml({ plan, code, studentName, organization, startDate, endDate }) {
  const criteria = plan?.formType === "workshop" ? WORKSHOP_CRITERIA : OFFICE_CRITERIA;
  const rows = criteria
    .map(
      (item, index) =>
        `<tr><td class="n">${index + 1}.</td><td>${esc(item)}</td><td></td><td></td><td></td><td></td><td></td></tr>`,
    )
    .join("");
  return `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>استمارة تقييم الطالب المتدرب ${esc(code || "")}</title>
<style>@page{size:A4;margin:14mm}body{font-family:"Simplified Arabic",Tahoma,Arial,sans-serif;color:#111;margin:0;font-size:13px}h1{text-align:center;font-size:19px;margin:0}h2{text-align:center;font-size:16px;margin:6px 0 14px;text-decoration:underline}
p{margin:6px 0;line-height:1.7}.meta{display:grid;grid-template-columns:1fr 1fr;gap:4px 24px;margin:12px 0}table{width:100%;border-collapse:collapse;margin-top:8px}th,td{border:1px solid #333;padding:4px 6px;text-align:right;font-size:12px}th{background:#f1f1f1;text-align:center}td.n{width:34px;text-align:center}
td:nth-child(n+3){width:52px}.rec p{margin:8px 0}.sign{display:flex;justify-content:space-between;margin-top:28px;font-weight:bold}.total{margin-top:6px;font-weight:bold}</style></head><body>
<h1>استمارة تقييم الطالب المتدرب</h1><h2>${esc(plan?.diploma || "")}${code ? ` — ${esc(code)}` : ""}</h2>
<p>الأخ/ ............................................ الكريم</p>
<p>تهديكم كلية الدراسات المتوسطة بجامعة الأزهر – غزة تحياتها آملين منكم تدريب الطالب والمساهمة الموضوعية في تقييمه من خلال تعبئة هذه الاستمارة (مدة التدريب شهر من تاريخ بدء التدريب).</p>
<p><b>شاكرين لكم حسن تعاونكم،،،</b></p>
<div class="meta"><p>اسم الطالب: <b>${esc(studentName || "")}</b></p><p>تاريخ بداية التدريب: <b>${esc(startDate || "__________")}</b></p><p>مكان التدريب: <b>${esc(organization || "")}</b></p><p>تاريخ نهاية التدريب: <b>${esc(endDate || "__________")}</b></p></div>
<table><tr><th>الرقم</th><th>البيان</th><th>ممتاز<br>5</th><th>جيد جداً<br>4</th><th>جيد<br>3</th><th>مقبول<br>2</th><th>سيئ<br>1</th></tr>${rows}</table>
<p class="total">المجموع: ........ / 100</p>
<div class="rec"><p>لو تصورنا أن مؤسستكم بحاجة لموظفين بنفس التخصص هل تقبلون الطالب المتدرب المذكور أعلاه موظفاً لديكم،،</p>
<p>&#9744; أوافق للأسباب التالية: ____________________________________________</p><p>&#9744; أتحفظ للأسباب التالية: ____________________________________________</p><p>&#9744; أرفض للأسباب التالية: ____________________________________________</p></div>
<div class="sign"><span>رئيس القسم</span><span>اسم وتوقيع مدير المؤسسة والختم</span></div></body></html>`;
}

export function downloadEvaluationForm(options) {
  const official = officialFormUrl(options.plan);
  if (official) {
    const anchor = document.createElement("a");
    anchor.href = official;
    anchor.download = decodeURIComponent(official.split("/").pop());
    anchor.click();
    return;
  }
  const url = URL.createObjectURL(new Blob([buildEvaluationFormHtml(options)], { type: "text/html;charset=utf-8" }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `استمارة_تقييم_${options.code || "الطالب"}.html`;
  anchor.click();
  URL.revokeObjectURL(url);
}

export function printEvaluationForm(options) {
  const official = officialFormUrl(options.plan);
  if (official) {
    // Open the PDF in the browser's viewer, where it can be printed as is.
    window.open(official, "_blank", "noopener");
    return;
  }
  const frame = document.createElement("iframe");
  frame.style.cssText = "position:fixed;width:0;height:0;border:0;left:-9999px";
  document.body.appendChild(frame);
  frame.contentDocument.open();
  frame.contentDocument.write(buildEvaluationFormHtml(options));
  frame.contentDocument.close();
  setTimeout(() => {
    frame.contentWindow.focus();
    frame.contentWindow.print();
    setTimeout(() => frame.remove(), 1000);
  }, 250);
}
