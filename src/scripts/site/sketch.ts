import { download } from "./calc";
import { autosave, dismissUndo, showUndo } from "./ux";

// Canvas sketchpad. Pointer (mouse/touch/stylus) drawing, fully client-side.
export function initSketch() {
  const canvas = document.getElementById("pad") as HTMLCanvasElement | null;
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  let color = "#1a1a1a";
  let size = 3;
  let erasing = false;
  let drawing = false;
  let lastX = 0, lastY = 0;

  function paintWhite() {
    const r = canvas!.getBoundingClientRect();
    ctx!.fillStyle = "#ffffff";
    ctx!.fillRect(0, 0, r.width, r.height);
  }
  const sheetSize = () => {
    const r = canvas!.getBoundingClientRect();
    const dpr = Math.min(devicePixelRatio || 1, 2);
    return { dpr, w: Math.max(1, Math.round(r.width * dpr)), h: Math.max(1, Math.round(r.height * dpr)) };
  };
  // Holds marks that fall outside the pad after a rotation, so turning back restores them.
  let kept = document.createElement("canvas");
  function keep() {
    const next = document.createElement("canvas");
    next.width = Math.max(kept.width, canvas!.width);
    next.height = Math.max(kept.height, canvas!.height);
    const k = next.getContext("2d")!;
    k.drawImage(kept, 0, 0);
    k.drawImage(canvas!, 0, 0);
    kept = next;
  }
  function fit() {
    const { dpr, w, h } = sheetSize();
    canvas!.width = w;
    canvas!.height = h;
    ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx!.lineCap = "round";
    ctx!.lineJoin = "round";
    paintWhite();
    ctx!.drawImage(kept, 0, 0, kept.width / dpr, kept.height / dpr);
  }
  // The sheet is saved as one PNG: line art compresses well and it restores exactly.
  let hasMarks = false;
  let loading = false;
  const auto = autosave<{ png: string; dpr: number } | null>("sketch", () => {
    if (!hasMarks) return null;
    keep();
    return { png: kept.toDataURL("image/png"), dpr: sheetSize().dpr };
  }, 600);
  function restoreSaved() {
    const saved = auto.saved;
    if (!saved?.png) return;
    loading = true;
    const image = new Image();
    image.onload = () => {
      const scale = sheetSize().dpr / (saved.dpr || 1);
      kept = document.createElement("canvas");
      kept.width = Math.round(image.width * scale);
      kept.height = Math.round(image.height * scale);
      kept.getContext("2d")!.drawImage(image, 0, 0, kept.width, kept.height);
      hasMarks = true;
      loading = false;
      fit();
    };
    image.onerror = () => { loading = false; };
    image.src = saved.png;
  }
  const pos = (e: PointerEvent) => {
    const r = canvas!.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  canvas.addEventListener("pointerdown", (e) => {
    if (loading) return;
    dismissUndo();
    drawing = true;
    hasMarks = true;
    canvas.setPointerCapture(e.pointerId);
    const p = pos(e);
    lastX = p.x; lastY = p.y;
    ctx.beginPath();
    ctx.fillStyle = erasing ? "#ffffff" : color;
    ctx.arc(p.x, p.y, (erasing ? size * 3 : size) / 2, 0, Math.PI * 2);
    ctx.fill();
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!drawing) return;
    const p = pos(e);
    ctx.strokeStyle = erasing ? "#ffffff" : color;
    ctx.lineWidth = erasing ? size * 3 : size;
    ctx.beginPath();
    ctx.moveTo(lastX, lastY);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
    lastX = p.x; lastY = p.y;
  });
  const end = () => { if (drawing) auto.schedule(); drawing = false; };
  canvas.addEventListener("pointerup", end);
  canvas.addEventListener("pointercancel", end);

  const setEraser = (on: boolean) => {
    erasing = on;
    document.getElementById("eraser")?.classList.toggle("active", on);
    if (on) document.querySelectorAll(".swatch").forEach((s) => s.classList.remove("active"));
  };
  document.querySelectorAll<HTMLButtonElement>(".swatch").forEach((b) => {
    b.addEventListener("click", () => {
      color = b.dataset.color || "#1a1a1a";
      setEraser(false);
      document.querySelectorAll(".swatch").forEach((s) => s.classList.remove("active"));
      b.classList.add("active");
    });
  });
  const brush = document.getElementById("brush") as HTMLInputElement | null;
  brush?.addEventListener("input", () => { size = parseInt(brush.value, 10) || 3; });
  document.getElementById("eraser")?.addEventListener("click", () => setEraser(!erasing));
  document.getElementById("clear")?.addEventListener("click", () => {
    if (!hasMarks || loading) return;
    keep();
    const before = kept;
    kept = document.createElement("canvas");
    hasMarks = false;
    fit();
    auto.saveNow();
    showUndo("Sketch cleared.", () => { kept = before; hasMarks = true; fit(); auto.saveNow(); });
  });
  document.getElementById("png")?.addEventListener("click", () => {
    canvas.toBlob((blob) => {
      if (blob) download(`sketch-${new Date().toISOString().slice(0, 10)}.png`, URL.createObjectURL(blob));
    }, "image/png");
  });
  document.getElementById("pdf")?.addEventListener("click", () => {
    canvas.toBlob(async (blob) => {
      if (!blob) return;
      const L = await import("pdf-lib");
      const doc = await L.PDFDocument.create();
      const png = await doc.embedPng(new Uint8Array(await blob.arrayBuffer()));
      const maxW = 1000;
      const scale = png.width > maxW ? maxW / png.width : 1;
      const w = png.width * scale, h = png.height * scale;
      const page = doc.addPage([w, h]);
      page.drawImage(png, { x: 0, y: 0, width: w, height: h });
      const out = await doc.save();
      download(`sketch-${new Date().toISOString().slice(0, 10)}.pdf`, URL.createObjectURL(new Blob([new Uint8Array(out).buffer], { type: "application/pdf" })));
    }, "image/png");
  });

  fit();
  restoreSaved();
  new ResizeObserver(() => {
    const { w, h } = sheetSize();
    if (!canvas.getBoundingClientRect().width || (w === canvas.width && h === canvas.height)) return;
    keep();
    fit();
  }).observe(canvas);
}
