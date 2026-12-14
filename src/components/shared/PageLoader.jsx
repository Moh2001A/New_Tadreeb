// Shown while a page's code is being downloaded (pages are loaded on demand, see App.jsx).
export default function PageLoader() {
  return (
    <div
      dir="rtl"
      role="status"
      aria-live="polite"
      className="flex min-h-dvh w-full items-center justify-center bg-[#F8FAFC] font-['Cairo']"
    >
      <div className="flex flex-col items-center gap-3 text-[#103B9B]">
        <span
          className="h-10 w-10 animate-spin rounded-full border-[3px] border-[#DCE5F5] border-t-[#103B9B]"
          aria-hidden="true"
        />
        <span className="text-[13px] font-semibold text-[#64748B]">جارٍ التحميل...</span>
      </div>
    </div>
  );
}
