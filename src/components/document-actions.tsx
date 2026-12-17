import { useEffect, useState } from "react";
import { Download, ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { btnLight } from "@/components/site-shell";
import { useLang } from "@/lib/i18n";
import { downloadBlob, readDownload } from "@/lib/file-download";

/** Stored PDFs retain their original content; opening is top-level, never a blocked cross-origin iframe. */
export function DocumentActions({ url, filename }: { url: string; filename: string }) {
  const { t } = useLang();
  const [blob, setBlob] = useState<Blob | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => { setBlob(null); setError(""); }, [url]);
  const prepare = async () => {
    if (busy) return;
    setBusy(true); setError("");
    try { setBlob(await readDownload(await fetch(url))); }
    catch { const message = t("Could not prepare this file. Refresh the page to renew its link, or open it in a new tab.", "ফাইল প্রস্তুত হয়নি। লিংক নবায়ন করতে পেজ রিফ্রেশ করো অথবা নতুন ট্যাবে খোলো।"); setError(message); toast.error(message); }
    finally { setBusy(false); }
  };
  return <div data-no-print className="my-3 space-y-2"><div className="flex flex-wrap gap-2">
    <a href={url} target="_blank" rel="noopener noreferrer" className={btnLight}><ExternalLink size={16}/>{t("Open file in new tab", "নতুন ট্যাবে ফাইল খোলো")}</a>
    <button type="button" disabled={busy || !url} title={!url ? t("File link unavailable", "ফাইলের লিংক পাওয়া যায়নি") : undefined} className={btnLight} onClick={() => blob ? downloadBlob(blob, filename) : void prepare()}><Download size={16}/>{busy ? t("Preparing download…", "ডাউনলোড প্রস্তুত হচ্ছে…") : blob ? t("Download file", "ফাইল ডাউনলোড") : t("Prepare download", "ডাউনলোড প্রস্তুত করো")}</button>
  </div>{blob && <p role="status" className="text-sm text-muted-foreground">{t("Ready. Tap Download file to save it.", "প্রস্তুত। সংরক্ষণ করতে ফাইল ডাউনলোড চাপো।")}</p>}{error && <p role="alert" className="text-sm text-destructive">{error}</p>}</div>;
}