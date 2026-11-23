import { useEffect, useState } from "react";

type DebugEntry = {
  id: number;
  time: string;
  source: string;
  message: string;
  stack?: string;
};

declare global {
  interface Window {
    __sscDebugError?: (error: unknown, source?: string) => void;
  }
}

function describe(error: unknown): { message: string; stack?: string } {
  if (error instanceof Error) return error.stack ? { message: error.message, stack: error.stack } : { message: error.message };
  if (typeof error === "string") return { message: error };
  try {
    return { message: JSON.stringify(error) ?? String(error) };
  } catch {
    return { message: String(error) };
  }
}

export function DebugErrorReporter() {
  const [enabled, setEnabled] = useState(false);
  const [entries, setEntries] = useState<DebugEntry[]>([]);
  const [expanded, setExpanded] = useState(true);

  useEffect(() => {
    const active = new URLSearchParams(window.location.search).get("debug") === "1";
    setEnabled(active);
    if (!active) return;

    let sequence = 0;
    const add = (error: unknown, source = "unknown") => {
      const detail = describe(error);
      setEntries((current) => [
        ...current,
        {
          id: ++sequence,
          time: new Date().toLocaleTimeString(),
          source,
          ...detail,
        },
      ].slice(-30));
    };

    const onError = (event: ErrorEvent) => add(event.error ?? event.message, "window.error");
    const onRejection = (event: PromiseRejectionEvent) => add(event.reason, "unhandledrejection");
    const onRouteError = (event: Event) => {
      const detail = (event as CustomEvent<{ error: unknown; source?: string }>).detail;
      add(detail?.error, detail?.source ?? "route-boundary");
    };

    window.__sscDebugError = add;
    window.addEventListener("error", onError);
    window.addEventListener("unhandledrejection", onRejection);
    window.addEventListener("ssc:route-error", onRouteError);
    return () => {
      delete window.__sscDebugError;
      window.removeEventListener("error", onError);
      window.removeEventListener("unhandledrejection", onRejection);
      window.removeEventListener("ssc:route-error", onRouteError);
    };
  }, []);

  if (!enabled) return null;

  const report = entries.map((entry) =>
    `[${entry.time}] ${entry.source}: ${entry.message}${entry.stack ? `\n${entry.stack}` : ""}`
  ).join("\n\n");

  return (
    <aside className="fixed bottom-3 right-3 z-[9999] w-[min(94vw,440px)] overflow-hidden rounded-xl border border-red-400 bg-slate-950 text-white shadow-2xl">
      <div className="flex items-center justify-between gap-3 border-b border-white/15 px-3 py-2">
        <strong className="text-xs tracking-wide text-red-300">DEBUG REPORTER · {entries.length} errors</strong>
        <div className="flex gap-2 text-xs">
          <button className="rounded bg-white/10 px-2 py-1" onClick={() => setEntries([])}>Clear</button>
          <button className="rounded bg-white/10 px-2 py-1" onClick={() => setExpanded((value) => !value)}>{expanded ? "Hide" : "Show"}</button>
          <button className="rounded bg-white/10 px-2 py-1" onClick={() => void navigator.clipboard?.writeText(report || "No errors captured.")}>Copy</button>
        </div>
      </div>
      {expanded && (
        <div className="max-h-[42vh] space-y-2 overflow-auto p-3 text-xs">
          {entries.length === 0 ? (
            <p className="text-slate-300">No runtime errors captured. Reproduce the issue while this panel is open.</p>
          ) : entries.map((entry) => (
            <article key={entry.id} className="rounded-lg bg-white/5 p-2">
              <p className="text-[10px] text-red-300">{entry.time} · {entry.source}</p>
              <p className="mt-1 whitespace-pre-wrap break-words">{entry.message}</p>
              {entry.stack && <pre className="mt-1 whitespace-pre-wrap break-words text-[10px] text-slate-400">{entry.stack}</pre>}
            </article>
          ))}
        </div>
      )}
    </aside>
  );
}
