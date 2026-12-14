import { useRef, useState } from "react";
import { UploadCloud } from "lucide-react";

/**
 * A file box that accepts drag-and-drop from the desktop as well as click-to-browse.
 * `onFile(file)` receives the first dropped/chosen file; validation stays with the caller.
 */
export default function FileDropZone({
  accept,
  onFile,
  icon: Icon = UploadCloud,
  title,
  hint,
  buttonLabel = "اختيار ملف",
  preview,
  error,
  disabled = false,
  children,
}) {
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);
  const depth = useRef(0);

  const openPicker = () => {
    if (!disabled) inputRef.current?.click();
  };

  const onDragEnter = (event) => {
    event.preventDefault();
    if (disabled) return;
    depth.current += 1;
    setDragging(true);
  };
  const onDragOver = (event) => {
    event.preventDefault();
    if (!disabled) event.dataTransfer.dropEffect = "copy";
  };
  const onDragLeave = (event) => {
    event.preventDefault();
    depth.current = Math.max(0, depth.current - 1);
    if (!depth.current) setDragging(false);
  };
  const onDrop = (event) => {
    event.preventDefault();
    depth.current = 0;
    setDragging(false);
    if (disabled) return;
    const file = event.dataTransfer.files?.[0];
    if (file) onFile(file);
  };

  return (
    <div
      role="button"
      tabIndex={disabled ? -1 : 0}
      aria-disabled={disabled}
      aria-label={title}
      onClick={openPicker}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          openPicker();
        }
      }}
      onDragEnter={onDragEnter}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
      className={[
        "group relative flex w-full flex-wrap items-center gap-3 rounded-xl border-2 border-dashed p-4 text-right outline-none transition-colors duration-200",
        "focus-visible:ring-2 focus-visible:ring-[#103B9B]/30",
        dragging
          ? "border-[#103B9B] bg-[#EAF0FC]"
          : error
            ? "border-red-300 bg-red-50/40 hover:border-red-400"
            : "border-[#CBD5E1] bg-[#F8FAFC] hover:border-[#103B9B]/60 hover:bg-[#F3F6FC]",
      ].join(" ")}
    >
      <span className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[#EAF0FB] text-[#103B9B]">
        {preview || <Icon size={21} />}
      </span>
      <div className="min-w-0 flex-1">
        <p className="m-0 text-[13px] font-bold text-[#172338]">{dragging ? "أفلت الملف هنا" : title}</p>
        <p className="m-0 mt-0.5 text-[11px] text-[#64748B]">{hint}</p>
        <p className="m-0 mt-0.5 text-[11px] text-[#94A3B8]">اسحب الملف وأفلته هنا أو اضغط للاختيار</p>
      </div>
      <span className="inline-flex h-9 shrink-0 items-center justify-center rounded-lg border border-[#DCE3ED] bg-white px-4 text-[12px] font-bold text-[#334155] transition group-hover:border-[#103B9B] group-hover:text-[#103B9B]">
        {buttonLabel}
      </span>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        hidden
        tabIndex={-1}
        onClick={(event) => event.stopPropagation()}
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) onFile(file);
        }}
      />
      {children}
    </div>
  );
}
