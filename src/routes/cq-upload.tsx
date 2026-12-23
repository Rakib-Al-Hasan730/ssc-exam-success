import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { CheckCircle2, Upload } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useLang } from "@/lib/i18n";
import { subjectName } from "@/lib/data";
import { RequireAuth, useAuth } from "@/hooks/use-auth";
import { btn, card, meta } from "@/components/site-shell";
import { playUiSound } from "@/lib/sound-effects";

export const Route = createFileRoute("/cq-upload")({
  validateSearch: (q: Record<string, unknown>) => ({ s: typeof q["s"] === "string" ? q["s"] : "physics" }),
  head: () => meta("Upload CQ Answers", "Upload photos or PDFs of your creative question answer sheets."),
  component: () => <RequireAuth><CqUpload /></RequireAuth>,
});

const ALLOWED = ["image/jpeg", "image/png", "image/webp", "application/pdf"];
const MAX = 10 * 1024 * 1024;

function CqUpload() {
  const { t, lang } = useLang();
  const { s } = Route.useSearch();
  const { user } = useAuth();
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const pick = (list: File[]) => {
    if (list.length > 10) return void toast.error(t("Choose up to 10 files.", "সর্বোচ্চ ১০টি ফাইল বেছে নাও।"));
    const bad = list.find((f) => !ALLOWED.includes(f.type) || f.size > MAX);
    if (bad) return void toast.error(t(`${bad.name}: only JPG, PNG, WEBP or PDF up to 10 MB`, `${bad.name}: শুধু ১০ MB পর্যন্ত JPG, PNG, WEBP বা PDF`));
    setFiles(list);
  };
  const submit = async () => {
    if (!user) return;
    setBusy(true);
    const paths: string[] = [];
    try {
      for (const file of files) {
        const path = `${user.id}/${crypto.randomUUID()}-${file.name.replace(/[^\w.-]/g, "_")}`;
        const { error } = await supabase.storage.from("cq-answers").upload(path, file, { contentType: file.type });
        if (error) throw error;
        paths.push(path);
      }
      const { error } = await supabase.from("cq_submissions").insert({ user_id: user.id, subject: s, file_paths: paths });
      if (error) throw error;
      setDone(true);
      playUiSound("success");
    } catch (error) {
      if (paths.length) {
        const { error: cleanupError } = await supabase.storage.from("cq-answers").remove(paths);
        if (cleanupError) console.error("CQ upload cleanup failed", cleanupError);
      }
      toast.error(error instanceof Error ? error.message : t("Submission failed. Please try again.", "জমা দেওয়া যায়নি। আবার চেষ্টা করো।"));
    } finally {
      setBusy(false);
    }
  };
  if (done) return (
    <div role="status" aria-live="polite" className="mx-auto max-w-md px-4 py-16 text-center">
      <CheckCircle2 className="mx-auto h-14 w-14 text-success" />
      <h1 className="mt-4 font-display text-2xl font-bold text-primary">{t("✅ Answers submitted!", "✅ উত্তর জমা হয়েছে!")}</h1>
      <p className="mt-2 text-sm text-muted-foreground">{t("Your teacher will check and publish marks soon.", "শিক্ষক শীঘ্রই মূল্যায়ন করে নম্বর প্রকাশ করবেন।")}</p>
      <Link to="/dashboard" className={`${btn} mt-6`}>{t("Back to Dashboard", "ড্যাশবোর্ডে ফিরে যাও")}</Link>
    </div>
  );
  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <div className={card} aria-busy={busy}>
        <h1 className="font-display text-2xl font-bold text-primary">{t("Upload CQ Answer Sheets", "সিকিউ উত্তরপত্র আপলোড")}</h1>
        <p id="cq-upload-file-help" className="mt-1 text-sm text-muted-foreground">{subjectName(s, lang)} · {t("JPG, PNG, WEBP or PDF · Max 10 files, 10 MB each", "JPG, PNG, WEBP বা PDF · সর্বোচ্চ ১০টি ফাইল, প্রতিটি ১০ MB")}</p>
        <label className="mt-5 flex cursor-pointer flex-col items-center gap-2 rounded-xl border-2 border-dashed border-accent bg-secondary p-6 text-center text-sm text-primary sm:p-10 has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-4 has-[:focus-visible]:outline-primary">
          <Upload className="h-8 w-8" />
          <span className="font-semibold">{t("Click to choose files", "ফাইল বেছে নিতে ক্লিক করো")}</span>
          <input type="file" aria-describedby="cq-upload-file-help" multiple accept="image/jpeg,image/png,image/webp,application/pdf" className="sr-only" onChange={(e) => pick(Array.from(e.target.files ?? []))} />
        </label>
        {files.length > 0 && <ul className="mt-4 space-y-1 text-sm">{files.map((f) => <li key={`${f.name}-${f.size}-${f.lastModified}`} className="break-words [overflow-wrap:anywhere] rounded-md border px-3 py-2">📄 {f.name}</li>)}</ul>}
        <button type="button" disabled={!files.length || busy} onClick={() => void submit()} className={`${btn} mt-5 w-full disabled:opacity-50`}>{busy ? t("Uploading…", "আপলোড হচ্ছে…") : t("Submit Answers", "উত্তর জমা দাও")}</button>
      </div>
    </div>
  );
}
