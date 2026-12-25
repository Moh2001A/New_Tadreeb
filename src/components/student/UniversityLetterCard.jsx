import { useState } from "react";
import { Download, FileText } from "lucide-react";

// The college's official letter to training organizations, placed in public/forms/.
const LETTER_URL = "/forms/university-letter.pdf";
const LETTER_NAME = "كتاب الجامعة لجهات التدريب.pdf";

/** The letter as a PDF, or an error when the file is missing (the host may answer with the site's own page). */
async function fetchLetter() {
  const response = await fetch(LETTER_URL);
  const blob = response.ok ? await response.blob() : null;
  if (!blob || (await blob.slice(0, 5).text()) !== "%PDF-") throw new Error("missing letter");
  return blob;
}

/** Lets the student download the letter to take to any organization they want to train at. */
export default function UniversityLetterCard() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const download = async () => {
    setLoading(true);
    setError("");
    try {
      const url = URL.createObjectURL(await fetchLetter());
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = LETTER_NAME;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
    } catch {
      setError("تعذّر تنزيل الكتاب حالياً. حاول لاحقاً أو تواصل مع المشرف الأكاديمي.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section
      aria-labelledby="university-letter-title"
      className="mb-4 rounded-xl border border-[#C9D7F2] bg-[#F5F8FF] p-4 sm:p-5"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <div className="flex min-w-0 flex-1 items-start gap-3 sm:items-center">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-[#EAF0FC] text-[#103B9B]">
            <FileText size={22} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h2 id="university-letter-title" className="m-0 text-[15px] font-bold leading-6 text-[#172033]">
              كتاب الجامعة لجهات التدريب
            </h2>
            <p className="m-0 mt-0.5 text-[12px] leading-6 text-[#64748B]">
              نزّل الكتاب وخذه معك إلى أي جهة ترغب بالتسجيل فيها.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={download}
          disabled={loading}
          className="inline-flex h-[44px] w-full shrink-0 items-center justify-center gap-2 rounded-lg border border-[#103B9B] bg-[#103B9B] px-5 text-[12px] font-semibold text-white transition hover:bg-[#0A2C78] disabled:cursor-wait disabled:opacity-70 sm:w-auto"
        >
          <Download size={16} aria-hidden="true" />
          {loading ? "جارٍ التنزيل..." : "تنزيل الكتاب (PDF)"}
        </button>
      </div>
      {error && (
        <p role="alert" className="m-0 mt-3 text-[12px] leading-6 text-red-600">
          {error}
        </p>
      )}
    </section>
  );
}
