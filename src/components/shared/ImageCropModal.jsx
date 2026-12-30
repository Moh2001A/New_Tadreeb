import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Crop, Move, RotateCcw, X, ZoomIn, ZoomOut } from "lucide-react";

const VIEW_WIDTH = 340;

/**
 * Crop an image to a fixed aspect ratio before saving it.
 * The user drags the picture to position it and zooms with the slider (or mouse wheel).
 * onConfirm receives a JPEG data URL of exactly outputWidth × outputWidth/aspect pixels.
 */
export default function ImageCropModal({
  src,
  aspect = 1,
  outputWidth = 800,
  title = "اقتصاص الصورة",
  circleGuide = false,
  onCancel,
  onConfirm,
}) {
  // The frame shrinks on phones so it always fits the dialog.
  const [viewW] = useState(() =>
    typeof window === "undefined" ? VIEW_WIDTH : Math.min(VIEW_WIDTH, Math.max(220, window.innerWidth - 88)),
  );
  const viewH = Math.round(viewW / aspect);
  const outW = outputWidth;
  const outH = Math.round(outputWidth / aspect);

  const imageRef = useRef(null);
  const drag = useRef(null);
  const [natural, setNatural] = useState(null);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [failed, setFailed] = useState(false);

  const baseScale = natural ? Math.max(viewW / natural.w, viewH / natural.h) : 1;
  const scale = baseScale * zoom;

  const clamp = useCallback(
    (next, currentScale) => {
      if (!natural) return next;
      const width = natural.w * currentScale;
      const height = natural.h * currentScale;
      return {
        x: Math.min(0, Math.max(viewW - width, next.x)),
        y: Math.min(0, Math.max(viewH - height, next.y)),
      };
    },
    [natural, viewW, viewH],
  );

  const centre = useCallback(
    (dims) => {
      const s = Math.max(viewW / dims.w, viewH / dims.h);
      setZoom(1);
      setOffset({ x: (viewW - dims.w * s) / 2, y: (viewH - dims.h * s) / 2 });
    },
    [viewW, viewH],
  );

  useEffect(() => {
    const handler = (event) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        onCancel();
      }
    };
    window.addEventListener("keydown", handler, true);
    return () => window.removeEventListener("keydown", handler, true);
  }, [onCancel]);

  const changeZoom = (value) => {
    if (!natural) return;
    const nextZoom = Math.min(3, Math.max(1, value));
    const nextScale = baseScale * nextZoom;
    // Keep the point in the middle of the frame fixed while zooming.
    const cx = (viewW / 2 - offset.x) / scale;
    const cy = (viewH / 2 - offset.y) / scale;
    setZoom(nextZoom);
    setOffset(clamp({ x: viewW / 2 - cx * nextScale, y: viewH / 2 - cy * nextScale }, nextScale));
  };

  const onPointerDown = (event) => {
    if (!natural) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { x: event.clientX, y: event.clientY, start: offset };
  };
  const onPointerMove = (event) => {
    if (!drag.current) return;
    const dx = event.clientX - drag.current.x;
    const dy = event.clientY - drag.current.y;
    setOffset(clamp({ x: drag.current.start.x + dx, y: drag.current.start.y + dy }, scale));
  };
  const onPointerUp = () => {
    drag.current = null;
  };

  const onKeyMove = (event) => {
    const step = event.shiftKey ? 20 : 6;
    const moves = { ArrowLeft: [step, 0], ArrowRight: [-step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] };
    const move = moves[event.key];
    if (!move) return;
    event.preventDefault();
    setOffset((current) => clamp({ x: current.x + move[0], y: current.y + move[1] }, scale));
  };

  const confirm = () => {
    const image = imageRef.current;
    if (!image || !natural) return;
    const canvas = document.createElement("canvas");
    canvas.width = outW;
    canvas.height = outH;
    const context = canvas.getContext("2d");
    context.fillStyle = "#FFFFFF";
    context.fillRect(0, 0, outW, outH);
    context.imageSmoothingQuality = "high";
    context.drawImage(image, -offset.x / scale, -offset.y / scale, viewW / scale, viewH / scale, 0, 0, outW, outH);
    onConfirm(canvas.toDataURL("image/jpeg", 0.88));
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[400] flex items-center justify-center bg-slate-900/60 p-4"
      dir="rtl"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onCancel();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="flex max-h-[94dvh] w-full max-w-[440px] flex-col overflow-hidden rounded-2xl bg-white font-['Cairo'] shadow-2xl"
      >
        <header className="flex items-start justify-between gap-3 border-b border-slate-100 px-5 py-4">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EAF0FC] text-[#103B9B]">
              <Crop size={19} />
            </span>
            <div>
              <h2 className="m-0 text-[16px] font-bold text-[#0A2C78]">{title}</h2>
              <p className="m-0 mt-0.5 text-[11px] text-[#64748B]">
                الأبعاد النهائية:{" "}
                <span dir="ltr" className="font-bold text-[#334155]">
                  {outW} × {outH}
                </span>{" "}
                بكسل
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label="إغلاق"
            onClick={onCancel}
            className="rounded-lg bg-slate-50 p-2 text-[#103B9B] hover:bg-slate-100"
          >
            <X size={18} />
          </button>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5">
          <div className="mx-auto w-full" style={{ maxWidth: viewW }}>
            <div
              dir="ltr"
              tabIndex={0}
              role="application"
              aria-label="منطقة الاقتصاص: اسحب الصورة لتحديد الجزء الظاهر"
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerCancel={onPointerUp}
              onKeyDown={onKeyMove}
              onWheel={(event) => changeZoom(zoom + (event.deltaY < 0 ? 0.1 : -0.1))}
              className="relative cursor-grab touch-none select-none overflow-hidden rounded-xl bg-[repeating-conic-gradient(#E2E8F0_0%_25%,#F8FAFC_0%_50%)] bg-[length:20px_20px] outline-none ring-[#103B9B]/40 focus-visible:ring-2 active:cursor-grabbing"
              style={{ width: viewW, height: viewH }}
            >
              {!failed && (
                <img
                  ref={imageRef}
                  src={src}
                  alt=""
                  draggable={false}
                  onLoad={(event) => {
                    const dims = { w: event.currentTarget.naturalWidth, h: event.currentTarget.naturalHeight };
                    setNatural(dims);
                    centre(dims);
                  }}
                  onError={() => setFailed(true)}
                  className="pointer-events-none absolute left-0 top-0 max-w-none origin-top-left"
                  style={
                    natural
                      ? {
                          width: natural.w * scale,
                          height: natural.h * scale,
                          transform: `translate(${offset.x}px, ${offset.y}px)`,
                        }
                      : { opacity: 0 }
                  }
                />
              )}
              {/* Rule-of-thirds guides */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3 border-2 border-white/90 shadow-[inset_0_0_0_1px_rgba(16,59,155,0.35)]"
              >
                {Array.from({ length: 9 }).map((_, index) => (
                  <span key={index} className="border border-white/35" />
                ))}
              </div>
              {/* Circle the image will show in where it is round (the header); corners outside it are dimmed. */}
              {circleGuide && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-[2px] rounded-full border-2 border-dashed border-white shadow-[0_0_0_9999px_rgba(15,23,42,0.35)]"
                />
              )}
              {failed && (
                <p className="absolute inset-0 flex items-center justify-center p-6 text-center text-[13px] text-red-600">
                  تعذر قراءة الصورة. جرّب ملفاً آخر.
                </p>
              )}
            </div>

            <p className="mt-3 flex items-center justify-center gap-1.5 text-[11px] text-[#64748B]">
              <Move size={13} />
              اسحب الصورة لتحديد الجزء الظاهر، واستخدم شريط التكبير للتقريب.
            </p>

            <div className="mt-4 flex items-center gap-3">
              <button
                type="button"
                aria-label="تصغير"
                onClick={() => changeZoom(zoom - 0.2)}
                className="rounded-lg border border-[#E0E7F2] p-2 text-[#334155] hover:bg-slate-50"
              >
                <ZoomOut size={16} />
              </button>
              <input
                type="range"
                min={1}
                max={3}
                step={0.01}
                value={zoom}
                onChange={(event) => changeZoom(Number(event.target.value))}
                aria-label="درجة التكبير"
                className="h-1.5 flex-1 cursor-pointer accent-[#103B9B]"
              />
              <button
                type="button"
                aria-label="تكبير"
                onClick={() => changeZoom(zoom + 0.2)}
                className="rounded-lg border border-[#E0E7F2] p-2 text-[#334155] hover:bg-slate-50"
              >
                <ZoomIn size={16} />
              </button>
              <button
                type="button"
                aria-label="إعادة الضبط"
                title="إعادة الضبط"
                onClick={() => natural && centre(natural)}
                className="rounded-lg border border-[#E0E7F2] p-2 text-[#334155] hover:bg-slate-50"
              >
                <RotateCcw size={16} />
              </button>
            </div>
          </div>
        </div>

        <footer className="border-t border-slate-100 px-5 py-4">
          <div className="btn-row mx-auto">
            <button
              type="button"
              disabled={!natural || failed}
              onClick={confirm}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-[#103B9B] px-5 text-[13px] font-bold text-white transition hover:bg-[#0A2C78] hover:shadow-md disabled:opacity-50"
            >
              <Crop size={16} />
              اعتماد الاقتصاص
            </button>
            <button
              type="button"
              onClick={onCancel}
              className="inline-flex h-11 items-center justify-center rounded-lg border border-[#E0E7F2] px-5 text-[13px] font-semibold text-[#334155] hover:bg-slate-50"
            >
              إلغاء
            </button>
          </div>
        </footer>
      </section>
    </div>,
    document.body,
  );
}
