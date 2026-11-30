import { useEffect, useRef, useState } from "react";
import type { PointerEvent } from "react";

type Point = { x: number; y: number };
export type AnswerStroke = {
  tool: "pen" | "marker" | "highlighter" | "eraser" | "rectangle" | "text";
  color: string;
  width: number;
  points: Point[];
  text?: string;
};

type Props = {
  src: string;
  fileName: string;
  initialStrokes?: AnswerStroke[] | null;
  onDraftChange: (strokes: AnswerStroke[]) => void | Promise<void>;
  onSave: (file: File) => void;
  saving?: boolean;
};

const COLORS = ["#dc2626", "#2563eb", "#16a34a", "#7c3aed", "#111827", "#f59e0b"];

export function AnswerSheetAnnotator({ src, fileName, initialStrokes, onDraftChange, onSave, saving = false }: Props) {
  const imageRef = useRef<HTMLImageElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const onDraftChangeRef = useRef(onDraftChange);
  onDraftChangeRef.current = onDraftChange;
  const [size, setSize] = useState({ width: 1200, height: 1600 });
  const [strokes, setStrokes] = useState<AnswerStroke[]>(() => Array.isArray(initialStrokes) ? initialStrokes : []);
  const [redoStack, setRedoStack] = useState<AnswerStroke[]>([]);
  const [activeStroke, setActiveStroke] = useState<AnswerStroke | null>(null);
  const [tool, setTool] = useState<AnswerStroke["tool"]>("pen");
  const [color, setColor] = useState("#dc2626");
  const [width, setWidth] = useState(5);
  const [zoom, setZoom] = useState(100);
  const [textDraft, setTextDraft] = useState("");
  const [draftStatus, setDraftStatus] = useState<"saving" | "saved" | "error">("saved");

  useEffect(() => {
    setStrokes(Array.isArray(initialStrokes) ? initialStrokes : []);
    setRedoStack([]);
  }, [src, initialStrokes]);

  useEffect(() => {
    setDraftStatus("saving");
    const timer = window.setTimeout(() => {
      void Promise.resolve(onDraftChangeRef.current(strokes)).then(() => setDraftStatus("saved")).catch(() => setDraftStatus("error"));
    }, 700);
    return () => window.clearTimeout(timer);
  }, [strokes]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;
    context.clearRect(0, 0, canvas.width, canvas.height);
    for (const stroke of [...strokes, ...(activeStroke ? [activeStroke] : [])]) {
      const first = stroke.points[0];
      if (!first) continue;
      context.save();
      context.globalCompositeOperation = stroke.tool === "eraser" ? "destination-out" : "source-over";
      context.globalAlpha = stroke.tool === "highlighter" ? 0.28 : 1;
      context.strokeStyle = stroke.tool === "highlighter" ? "#facc15" : stroke.color;
      context.fillStyle = stroke.color;
      context.lineWidth = stroke.tool === "highlighter" ? Math.max(14, stroke.width * 3) : stroke.tool === "marker" ? Math.max(10, stroke.width * 2.2) : stroke.width;
      context.lineCap = "round";
      context.lineJoin = "round";

      if (stroke.tool === "text") {
        context.globalCompositeOperation = "source-over";
        context.globalAlpha = 1;
        context.font = "bold " + Math.max(22, stroke.width * 5) + "px Arial, sans-serif";
        context.textBaseline = "top";
        (stroke.text ?? "").split("\n").forEach((line, index) => context.fillText(line, first.x, first.y + index * Math.max(26, stroke.width * 6)));
      } else if (stroke.tool === "rectangle") {
        const last = stroke.points[stroke.points.length - 1] ?? first;
        context.globalCompositeOperation = "source-over";
        context.globalAlpha = 1;
        context.strokeRect(first.x, first.y, last.x - first.x, last.y - first.y);
      } else {
        context.beginPath();
        context.moveTo(first.x, first.y);
        for (const point of stroke.points.slice(1)) context.lineTo(point.x, point.y);
        if (stroke.points.length === 1) context.lineTo(first.x + 0.1, first.y + 0.1);
        context.stroke();
      }
      context.restore();
    }
  }, [strokes, activeStroke, size]);

  const pointFromEvent = (event: PointerEvent<HTMLCanvasElement>): Point => {
    const rect = event.currentTarget.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * size.width,
      y: ((event.clientY - rect.top) / rect.height) * size.height,
    };
  };

  const beginStroke = (event: PointerEvent<HTMLCanvasElement>) => {
    if (saving) return;
    event.preventDefault();
    const point = pointFromEvent(event);
    if (tool === "text") {
      if (!textDraft.trim()) {
        setDraftStatus("error");
        return;
      }
      setStrokes(current => [...current, { tool: "text", color, width, points: [point], text: textDraft.trim() }]);
      setRedoStack([]);
      setTextDraft("");
      return;
    }
    event.currentTarget.setPointerCapture(event.pointerId);
    setActiveStroke({ tool, color, width, points: [point] });
  };

  const moveStroke = (event: PointerEvent<HTMLCanvasElement>) => {
    if (!activeStroke) return;
    event.preventDefault();
    const point = pointFromEvent(event);
    setActiveStroke(current => current ? { ...current, points: [...current.points, point] } : null);
  };

  const finishStroke = () => {
    if (!activeStroke) return;
    setStrokes(current => [...current, activeStroke]);
    setRedoStack([]);
    setActiveStroke(null);
  };

  const undo = () => {
    if (!strokes.length) return;
    const last = strokes[strokes.length - 1];
    if (!last) return;
    setRedoStack(current => [...current, last]);
    setStrokes(current => current.slice(0, -1));
  };

  const redo = () => {
    if (!redoStack.length) return;
    const next = redoStack[redoStack.length - 1];
    if (!next) return;
    setStrokes(current => [...current, next]);
    setRedoStack(current => current.slice(0, -1));
  };

  const saveMarkedImage = () => {
    const image = imageRef.current;
    const overlay = canvasRef.current;
    if (!image || !overlay || !image.complete) return;
    const output = document.createElement("canvas");
    output.width = size.width;
    output.height = size.height;
    const context = output.getContext("2d");
    if (!context) return;
    context.drawImage(image, 0, 0, size.width, size.height);
    context.drawImage(overlay, 0, 0);
    output.toBlob(blob => {
      if (!blob) return;
      const safeName = fileName.replace(/\.[^.]+$/, "").replace(/[^a-zA-Z0-9._-]/g, "_");
      onSave(new File([blob], safeName + "-marked.png", { type: "image/png" }));
    }, "image/png");
  };

  const toolClass = (active: boolean) => active
    ? "rounded-lg bg-primary px-3 py-2.5 text-xs font-bold text-primary-foreground"
    : "rounded-lg border border-border bg-background px-3 py-2.5 text-xs font-bold";

  return (
    <section className="mt-3 overflow-hidden rounded-xl border border-primary/30 bg-muted/20 p-2 sm:p-3">
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <button type="button" aria-pressed={tool === "pen"} onClick={() => setTool("pen")} className={toolClass(tool === "pen")}>Pen</button>
        <button type="button" aria-pressed={tool === "marker"} onClick={() => setTool("marker")} className={toolClass(tool === "marker")}>Marker</button>
        <button type="button" aria-pressed={tool === "highlighter"} onClick={() => setTool("highlighter")} className={toolClass(tool === "highlighter")}>Highlighter</button>
        <button type="button" aria-pressed={tool === "rectangle"} onClick={() => setTool("rectangle")} className={toolClass(tool === "rectangle")}>□ Box</button>
        <button type="button" aria-pressed={tool === "text"} onClick={() => setTool("text")} className={toolClass(tool === "text")}>T Text</button>
        <button type="button" aria-pressed={tool === "eraser"} onClick={() => setTool("eraser")} className={toolClass(tool === "eraser")}>Eraser</button>
        <button type="button" disabled={!strokes.length} onClick={undo} className="rounded-lg border border-border bg-background px-3 py-2.5 text-xs font-bold disabled:opacity-40">↶ Undo</button>
        <button type="button" disabled={!redoStack.length} onClick={redo} className="rounded-lg border border-border bg-background px-3 py-2.5 text-xs font-bold disabled:opacity-40">↷ Redo</button>
        <button type="button" onClick={() => { setStrokes([]); setRedoStack([]); }} className="rounded-lg border border-border bg-background px-3 py-2.5 text-xs font-bold">Clear</button>
      </div>
      {tool === "text" && <label className="mb-3 block text-xs font-bold text-foreground">খাতায় লেখার টেক্সট
        <textarea value={textDraft} onChange={event => setTextDraft(event.target.value)} rows={2} placeholder="কীবোর্ড দিয়ে মন্তব্য লিখুন, তারপর ছবির যেখানে বসাতে চান সেখানে ট্যাপ করুন…" className="mt-1 w-full rounded-lg border border-border bg-background p-3 text-sm font-normal outline-none focus:ring-2 focus:ring-primary/30"/>
        <span className="mt-1 block font-normal text-muted-foreground">Text Tool চালু রেখে ছবির জায়গায় ট্যাপ করলে লেখা বসবে।</span>
      </label>}
      <div className="mb-3 flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-1.5">{COLORS.map(value => <button key={value} type="button" aria-label={"Pen color " + value} onClick={() => setColor(value)} className={"h-7 w-7 rounded-full border-2 " + (color === value ? "border-foreground ring-2 ring-primary/30" : "border-white")} style={{ backgroundColor: value }}/>)}</div>
        <label className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">Pen size <input type="range" min={2} max={18} value={width} onChange={event => setWidth(Number(event.target.value))}/><span>{width}px</span></label>
        <div className="ml-auto flex items-center gap-1"><button type="button" onClick={() => setZoom(value => Math.max(50, value - 10))} className="rounded-md border border-border bg-background px-2 py-1 text-xs font-bold">−</button><span className="min-w-10 text-center text-xs font-semibold">{zoom}%</span><button type="button" onClick={() => setZoom(value => Math.min(200, value + 10))} className="rounded-md border border-border bg-background px-2 py-1 text-xs font-bold">+</button></div>
        <span className="text-[11px] text-muted-foreground">{draftStatus === "saving" ? "Draft save হচ্ছে…" : draftStatus === "saved" ? "Draft auto-saved ✓" : "Text লিখে ছবিতে ট্যাপ করো অথবা আবার Save চেষ্টা করো"}</span>
      </div>
      <div className="relative mx-auto max-h-[72vh] w-full overflow-auto rounded-lg bg-white shadow-inner">
        <div className="relative mx-auto" style={{ aspectRatio: size.width + " / " + size.height, width: zoom + "%" }}>
          <img ref={imageRef} crossOrigin="anonymous" src={src} alt="Student answer sheet" className="absolute inset-0 h-full w-full select-none object-contain" draggable={false} onLoad={event => setSize({ width: event.currentTarget.naturalWidth || 1200, height: event.currentTarget.naturalHeight || 1600 })}/>
          <canvas ref={canvasRef} width={size.width} height={size.height} className="absolute inset-0 h-full w-full touch-none" onPointerDown={beginStroke} onPointerMove={moveStroke} onPointerUp={finishStroke} onPointerCancel={finishStroke} onPointerLeave={finishStroke}/>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-muted-foreground">Original খাতা অপরিবর্তিত থাকবে। Marking আলাদা Layer-এ auto-save হয়।</p>
        <button type="button" disabled={saving} onClick={saveMarkedImage} className="rounded-lg bg-primary px-4 py-2.5 text-sm font-extrabold text-primary-foreground disabled:opacity-50">{saving ? "Saving…" : "Save & Publish Marked Sheet"}</button>
      </div>
    </section>
  );
}
