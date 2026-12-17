import { useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Printer, X } from "lucide-react";
import { toast } from "sonner";
import { useLang } from "@/lib/i18n";
import { buildPrintDocument, printStyleLinks } from "@/lib/print-document";
import { preparePrintMath } from "@/components/math-text";
import { btn, btnLight } from "@/components/site-shell";

export function PrintButton({ targetId, title, disabled = false }: { targetId: string; title: string; disabled?: boolean }) {
  const { t, lang } = useLang();
  const [html, setHtml] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);
  const frame = useRef<HTMLIFrameElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const close = () => { setHtml(null); setReady(false); trigger.current?.focus(); };
  const preview = async () => {
    if (busy) return;
    setBusy(true); setReady(false);
    try {
      const target = document.getElementById(targetId);
      if (!target) throw new Error(t("Print content is not available yet.", "প্রিন্ট করার তথ্য এখনো প্রস্তুত নয়।"));
      const clone = target.cloneNode(true) as HTMLElement;
      await preparePrintMath(clone);
      setHtml(buildPrintDocument(clone, title, lang, printStyleLinks()));
    } catch (error) { toast.error(error instanceof Error ? error.message : t("Could not prepare PDF.", "PDF তৈরি করা যায়নি।")); }
    finally { setBusy(false); }
  };
  const onLoad = async () => {
    try {
      const doc = frame.current?.contentDocument;
      if (!doc) throw new Error("Print preview unavailable");
      await doc.fonts.ready;
      const bengali = await doc.fonts.load('400 12px "Hind Siliguri"', 'বাংলা');
      if (!bengali.length) throw new Error(t("Bengali font did not load. Check your connection and reopen the preview.", "বাংলা ফন্ট লোড হয়নি। ইন্টারনেট সংযোগ দেখে প্রিভিউ আবার খোলো।"));
      await Promise.all(Array.from(doc.images).map(image => image.decode()));
      setReady(true);
      frame.current?.contentWindow?.focus();
    } catch (error) { toast.error(error instanceof Error ? error.message : "Print assets failed to load"); }
  };
  return <><button ref={trigger} type="button" data-no-print disabled={disabled || busy} title={disabled ? t("Content must finish loading first", "তথ্য লোড হওয়া পর্যন্ত অপেক্ষা করো") : undefined} onClick={() => void preview()} className={btnLight}><Printer className="h-4 w-4"/>{busy ? t("Preparing…", "প্রস্তুত হচ্ছে…") : t("Print / Save as PDF", "প্রিন্ট / PDF সংরক্ষণ")}</button>
    {html !== null && createPortal(<div className="print-preview-backdrop" role="dialog" aria-modal="true" aria-label={t("PDF print preview", "PDF প্রিন্ট প্রিভিউ")} onKeyDown={event => { if (event.key === "Escape") close(); }}>
      <div className="print-preview-panel"><div className="print-preview-toolbar"><div><h2 className="font-bold">{title}</h2><p className="text-sm text-muted-foreground">{t("Choose Save as PDF in the print dialog. A4 paper is selected.", "প্রিন্ট মেনুতে Save as PDF বেছে নাও। কাগজের আকার A4।")}</p><p role="status" className="text-sm">{ready ? t("Ready to print", "প্রিন্টের জন্য প্রস্তুত") : t("Loading fonts and images…", "ফন্ট ও ছবি লোড হচ্ছে…")}</p></div>
      <button type="button" disabled={!ready} title={!ready ? t("Waiting for fonts and images", "ফন্ট ও ছবি লোড হচ্ছে") : undefined} className={btn} onClick={() => { frame.current?.contentWindow?.focus(); frame.current?.contentWindow?.print(); }}><Printer size={18}/>{t("Print / Save as PDF", "প্রিন্ট / PDF সংরক্ষণ")}</button>
      <button type="button" autoFocus className={btnLight} onClick={close} aria-label={t("Close print preview", "প্রিন্ট প্রিভিউ বন্ধ করো")}><X size={18}/>{t("Close", "বন্ধ করো")}</button></div>
      <iframe ref={frame} title={t("A4 document preview", "A4 ডকুমেন্ট প্রিভিউ")} srcDoc={html} onLoad={() => void onLoad()} className="print-preview-frame"/></div>
    </div>, document.body)}
  </>;
}