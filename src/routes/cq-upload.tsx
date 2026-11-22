import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { CheckCircle2, Upload } from "lucide-react";
import { useLang } from "@/lib/i18n";
import { btn, card, meta } from "@/components/site-shell";

export const Route = createFileRoute("/cq-upload")({
  head: () => meta("Upload CQ Answers", "Upload photos of your creative question answer sheets."),
  component: CqUpload,
});

function CqUpload() {
  const { t } = useLang();
  const [files, setFiles] = useState<string[]>([]);
  const [done, setDone] = useState(false);
  if (done) return (
    <div className="mx-auto max-w-md px-4 py-16 text-center">
      <CheckCircle2 className="mx-auto h-14 w-14 text-success" />
      <h1 className="mt-4 font-display text-2xl font-bold text-primary">{t("Answers submitted!", "উত্তর জমা হয়েছে!")}</h1>
      <p className="mt-2 text-sm text-muted-foreground">{t("Your teacher will check and publish marks soon.", "শিক্ষক শীঘ্রই মূল্যায়ন করে নম্বর প্রকাশ করবেন।")}</p>
      <Link to="/dashboard" className={`${btn} mt-6`}>{t("Back to Dashboard", "ড্যাশবোর্ডে ফিরে যাও")}</Link>
    </div>
  );
  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <div className={card}>
        <h1 className="font-display text-2xl font-bold text-primary">{t("Upload CQ Answer Sheets", "সিকিউ উত্তরপত্র আপলোড")}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t("JPG, PNG or PDF · Max 10 pages", "JPG, PNG বা PDF · সর্বোচ্চ ১০ পৃষ্ঠা")}</p>
        <label className="mt-5 flex cursor-pointer flex-col items-center gap-2 rounded-xl border-2 border-dashed border-accent bg-secondary p-10 text-center text-sm text-primary">
          <Upload className="h-8 w-8" />
          <span className="font-semibold">{t("Click to choose files", "ফাইল বেছে নিতে ক্লিক করো")}</span>
          <input type="file" multiple accept="image/*,.pdf" className="hidden" onChange={(e) => setFiles(Array.from(e.target.files ?? []).map((f) => f.name))} />
        </label>
        {files.length > 0 && <ul className="mt-4 space-y-1 text-sm">{files.map((f) => <li key={f} className="rounded-md border px-3 py-2">📄 {f}</li>)}</ul>}
        <button disabled={!files.length} onClick={() => setDone(true)} className={`${btn} mt-5 w-full disabled:opacity-50`}>{t("Submit Answers", "উত্তর জমা দাও")}</button>
      </div>
    </div>
  );
}
