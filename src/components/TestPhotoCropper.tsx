import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { createPortal } from "react-dom";

const SANS = "'DM Sans', ui-sans-serif, system-ui, sans-serif";
const DISPLAY = "'DM Serif Text', Georgia, serif";

/** Width : height of the saved strip that holds the test's result window. */
export const STRIP_RATIO = 4;
const OUTPUT_WIDTH = 800;

interface TestPhotoCropperProps {
  src: string;
  title: string;
  accent: string;
  onCancel: () => void;
  onDone: (croppedDataUrl: string) => void;
}

/**
 * Lets the person zoom, drag and rotate a photo of a test so the result lines
 * sit inside a highlighted strip, then saves just that strip as a small image.
 */
export default function TestPhotoCropper({ src, title, accent, onCancel, onDone }: TestPhotoCropperProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [size, setSize] = useState({ w: 320, h: 260 });
  const [zoom, setZoom] = useState(1.6);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [rotation, setRotation] = useState(0);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef<{ dist: number; zoom: number } | null>(null);

  useEffect(() => {
    const image = new Image();
    image.onload = () => setImg(image);
    image.src = src;
  }, [src]);

  useEffect(() => {
    const measure = () => {
      const w = Math.min((wrapRef.current?.clientWidth ?? 320) || 320, 520);
      setSize({ w, h: Math.round(w * 0.8) });
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  const bandH = size.w / STRIP_RATIO;
  const bandTop = (size.h - bandH) / 2;

  /** Draws the image with the current zoom, pan and rotation. */
  const paint = (ctx: CanvasRenderingContext2D, w: number, h: number) => {
    if (!img) return;
    const rotated = rotation % 180 !== 0;
    const iw = rotated ? img.height : img.width;
    const ih = rotated ? img.width : img.height;
    const base = Math.max(w / iw, h / ih);
    ctx.save();
    ctx.translate(w / 2 + offset.x, h / 2 + offset.y);
    ctx.rotate((rotation * Math.PI) / 180);
    ctx.scale(base * zoom, base * zoom);
    ctx.drawImage(img, -img.width / 2, -img.height / 2);
    ctx.restore();
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !img) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = size.w * dpr;
    canvas.height = size.h * dpr;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = "#1f1a14";
    ctx.fillRect(0, 0, size.w, size.h);
    paint(ctx, size.w, size.h);
    // dim everything outside the strip
    ctx.fillStyle = "rgba(20, 16, 12, 0.55)";
    ctx.fillRect(0, 0, size.w, bandTop);
    ctx.fillRect(0, bandTop + bandH, size.w, size.h - bandTop - bandH);
    ctx.strokeStyle = "#fffdf9";
    ctx.lineWidth = 2;
    ctx.strokeRect(1, bandTop, size.w - 2, bandH);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [img, size, zoom, offset, rotation]);

  const onPointerDown = (e: PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      pinch.current = { dist: Math.hypot(a.x - b.x, a.y - b.y), zoom };
    }
  };
  const onPointerMove = (e: PointerEvent<HTMLCanvasElement>) => {
    const prev = pointers.current.get(e.pointerId);
    if (!prev) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 2 && pinch.current) {
      const [a, b] = [...pointers.current.values()];
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      setZoom(Math.min(8, Math.max(1, (pinch.current.zoom * dist) / pinch.current.dist)));
      return;
    }
    setOffset((o) => ({ x: o.x + (e.clientX - prev.x), y: o.y + (e.clientY - prev.y) }));
  };
  const onPointerUp = (e: PointerEvent<HTMLCanvasElement>) => {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size < 2) pinch.current = null;
  };

  const save = () => {
    if (!img) return;
    const out = document.createElement("canvas");
    out.width = OUTPUT_WIDTH;
    out.height = OUTPUT_WIDTH / STRIP_RATIO;
    const ctx = out.getContext("2d");
    if (!ctx) return;
    const k = OUTPUT_WIDTH / size.w;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, out.width, out.height);
    ctx.scale(k, k);
    ctx.translate(0, -bandTop);
    paint(ctx, size.w, size.h);
    onDone(out.toDataURL("image/jpeg", 0.85));
  };

  const button = (primary: boolean): CSSProperties => ({
    flex: primary ? 2 : 1,
    padding: "13px 16px",
    borderRadius: 999,
    border: primary ? "none" : "1px solid rgba(125,129,93,0.3)",
    background: primary ? "#33291f" : "#fffdf9",
    color: primary ? "#fbf8f2" : "#33291f",
    fontFamily: SANS,
    fontSize: 15,
    fontWeight: 700,
    cursor: "pointer",
  });

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Crop ${title}`}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 10000,
        background: "rgba(51,41,31,0.45)",
        display: "flex",
        alignItems: "flex-end",
        justifyContent: "center",
        fontFamily: SANS,
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: 560,
          maxHeight: "94vh",
          overflowY: "auto",
          background: "#fbf8f2",
          borderRadius: "28px 28px 0 0",
          padding: "14px 20px calc(18px + env(safe-area-inset-bottom))",
          boxSizing: "border-box",
        }}
      >
        <div style={{ width: 42, height: 5, margin: "0 auto 12px", borderRadius: 999, background: "#d8cfbf" }} />
        <p style={{ margin: 0, fontSize: 11.5, fontWeight: 700, letterSpacing: "0.14em", textTransform: "uppercase", color: accent }}>
          {title}
        </p>
        <h2 style={{ margin: "4px 0 4px", fontFamily: DISPLAY, fontSize: 22, fontWeight: 600, color: "#33291f" }}>
          Zoom in on the lines
        </h2>
        <p style={{ margin: "0 0 12px", fontSize: 14, lineHeight: 1.5, color: "#766858" }}>
          Drag and zoom so the result window fits inside the bright strip. Only the strip is saved, so you can compare
          lines day by day.
        </p>

        <div ref={wrapRef} style={{ width: "100%", display: "flex", justifyContent: "center" }}>
          <canvas
            ref={canvasRef}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
            onWheel={(e) => setZoom((z) => Math.min(8, Math.max(1, z * (e.deltaY < 0 ? 1.08 : 0.93))))}
            aria-label="Photo of the test. Drag to move, pinch or use the slider to zoom."
            style={{ width: size.w, height: size.h, borderRadius: 18, touchAction: "none", cursor: "grab", display: "block" }}
          />
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 12, margin: "14px 2px 6px" }}>
          <span aria-hidden="true" style={{ fontSize: 13, color: "#766858" }}>−</span>
          <input
            type="range"
            min={1}
            max={8}
            step={0.05}
            value={zoom}
            onChange={(e) => setZoom(Number(e.target.value))}
            aria-label="Zoom"
            style={{ flex: 1, accentColor: "#7d815d" }}
          />
          <span aria-hidden="true" style={{ fontSize: 15, color: "#766858" }}>+</span>
          <button
            type="button"
            onClick={() => {
              setRotation((r) => (r + 90) % 360);
              setOffset({ x: 0, y: 0 });
            }}
            aria-label="Rotate photo"
            style={{
              flex: "0 0 auto",
              padding: "8px 12px",
              borderRadius: 999,
              border: "1px solid rgba(125,129,93,0.3)",
              background: "#fffdf9",
              color: "#33291f",
              fontFamily: SANS,
              fontSize: 13,
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            ↻ Rotate
          </button>
        </div>
        <p style={{ margin: "0 0 14px", fontSize: 12.5, color: "#776a5a" }}>
          Tip: lay the test flat in good light, and turn it sideways so the lines run up and down.
        </p>

        <div style={{ display: "flex", gap: 10 }}>
          <button type="button" onClick={onCancel} style={button(false)}>
            Cancel
          </button>
          <button type="button" onClick={save} disabled={!img} style={{ ...button(true), opacity: img ? 1 : 0.5 }}>
            Save strip
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
