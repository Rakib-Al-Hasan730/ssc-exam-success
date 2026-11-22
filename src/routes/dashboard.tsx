import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowUpRight, BookOpen, CalendarDays, ChartNoAxesCombined, ClipboardCheck, Sparkles, Trophy } from "lucide-react";
import { useLang } from "@/lib/i18n";
import { useAuth, RequireAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { subjectName } from "@/lib/data";
import { btn, card, meta } from "@/components/site-shell";

export const Route = createFileRoute("/dashboard")({
  head: () => meta("Student Dashboard", "Your exams, scores and progress at a glance."),
  component: () => <RequireAuth><Dashboard /></RequireAuth>,
});

function Dashboard() {
  const { t, lang } = useLang();
  const { user } = useAuth();
  const profile = user?.user_metadata ?? {};
  const studentName = String(profile.full_name ?? profile.name ?? "").trim();
  const group = String(profile.group ?? "").trim();
  const school = String(profile.school ?? profile.college ?? profile.institution ?? "").trim();
  const profileDetails = [group, school].filter(Boolean).join(" · ");

  const { data: attempts = [], isLoading, error } = useQuery({
    queryKey: ["student-attempts", user?.id],
    enabled: !!user?.id,
    queryFn: async () => {
      const [practice, live] = await Promise.all([
        supabase.from("exam_attempts").select("id, subject, correct, incorrect, unanswered, total, created_at").eq("user_id", user!.id).order("created_at", { ascending: false }),
        supabase.from("live_exam_attempts").select("id, exam_id, correct, incorrect, unanswered, score, total, created_at").eq("user_id", user!.id).not("submitted_at", "is", null).order("created_at", { ascending: false }),
      ]);
      if (practice.error) throw practice.error;
      if (live.error) throw live.error;
      const examIds = (live.data ?? []).map(row => row.exam_id);
      const { data: exams, error: examError } = examIds.length
        ? await supabase.from("live_exams").select("id, title, subject").in("id", examIds)
        : { data: [], error: null };
      if (examError) throw examError;
      const examMap = new Map((exams ?? []).map(ex => [ex.id, ex] as const));
      return [
        ...(practice.data ?? []).map(row => ({ ...row, title: "", live: false, score: row.correct })),
        ...(live.data ?? []).map(row => ({ ...row, subject: examMap.get(row.exam_id)?.subject ?? "", title: examMap.get(row.exam_id)?.title ?? "Live Exam", live: true })),
      ].sort((a,b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    },
  });

  const totalExams = attempts.length;
  const average = totalExams
    ? Math.round(attempts.reduce((sum, a) => sum + (a.total ? (Number(a.score) / Number(a.total)) * 100 : 0), 0) / totalExams)
    : 0;

  return (
    <div className="min-h-[85vh] bg-[radial-gradient(ellipse_at_top,_rgba(29,78,216,0.08),_transparent_42%),var(--surface-muted)]">
      <div className="mx-auto max-w-6xl px-4 pb-12 pt-8 sm:px-6 sm:pt-12">
        <section className="relative mb-7 overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#081B3F] via-[#12306E] to-[#1D4ED8] p-6 text-white shadow-[0_24px_70px_-28px_rgba(8,27,63,0.65)] sm:p-9">
          <div className="pointer-events-none absolute -right-12 -top-24 h-72 w-72 rounded-full border border-white/10"/>
          <div className="pointer-events-none absolute -right-1 -top-14 h-52 w-52 rounded-full border border-white/10"/>
          <div className="relative flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
            <div className="min-w-0">
              <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[10px] font-extrabold uppercase tracking-[0.18em] text-blue-100"><Sparkles className="h-3.5 w-3.5"/> Student workspace</div>
              <h1 className="font-display text-2xl font-extrabold tracking-tight sm:text-3xl">{studentName ? t(`Welcome back, ${studentName}`, `স্বাগতম, ${studentName}`) : t("Welcome to your Dashboard", "তোমার ড্যাশবোর্ডে স্বাগতম")}</h1>
              <p className="mt-2 text-sm text-blue-100">{profileDetails || t("Your personal exam progress", "তোমার ব্যক্তিগত পরীক্ষার অগ্রগতি")}</p>
            </div>
            <Link to="/subjects" search={{ s: undefined }} className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-extrabold text-[#12306E] shadow-lg transition hover:-translate-y-0.5 hover:bg-blue-50">{t("Explore subjects", "বিষয় বেছে নাও")}<ArrowUpRight className="h-4 w-4"/></Link>
          </div>
          <div className="relative mt-7 flex flex-wrap gap-4 border-t border-white/15 pt-5 text-xs text-blue-100"><span className="inline-flex items-center gap-2"><BookOpen className="h-4 w-4"/> Practice & learn</span><span className="inline-flex items-center gap-2"><Trophy className="h-4 w-4"/> Track your results</span></div>
        </section>

        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="group rounded-2xl border border-border/70 bg-card p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-lg">
            <div className="flex items-center justify-between"><span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">{t("Exams Taken", "সম্পন্ন পরীক্ষা")}</span><span className="grid h-10 w-10 place-items-center rounded-xl bg-blue-50 text-blue-700"><ClipboardCheck className="h-5 w-5"/></span></div>
            <div className="mt-4 font-display text-3xl font-extrabold tracking-tight text-foreground">{isLoading ? "…" : totalExams}</div><p className="mt-1 text-xs text-muted-foreground">{t("Completed practice and live exams", "সম্পন্ন প্র্যাকটিস ও লাইভ পরীক্ষা")}</p>
          </div>
          <div className="group rounded-2xl border border-border/70 bg-card p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-lg">
            <div className="flex items-center justify-between"><span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">{t("Average Score", "গড় নম্বর")}</span><span className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-50 text-emerald-700"><ChartNoAxesCombined className="h-5 w-5"/></span></div>
            <div className="mt-4 font-display text-3xl font-extrabold tracking-tight text-foreground">{isLoading ? "…" : `${average}%`}</div><p className="mt-1 text-xs text-muted-foreground">{t("Average across all completed exams", "সব পরীক্ষার গড় ফলাফল")}</p>
          </div>
          <div className="group rounded-2xl border border-border/70 bg-card p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-lg sm:col-span-2 lg:col-span-1">
            <div className="flex items-center justify-between"><span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">{t("Account", "অ্যাকাউন্ট")}</span><span className="grid h-10 w-10 place-items-center rounded-xl bg-violet-50 text-violet-700"><Trophy className="h-5 w-5"/></span></div>
            <div className="mt-4 truncate font-display text-lg font-extrabold text-foreground">{user?.phone ?? "—"}</div><p className="mt-1 text-xs text-muted-foreground">{t("Your registered mobile number", "তোমার নিবন্ধিত মোবাইল নম্বর")}</p>
          </div>
        </section>

        <section className="mt-7 overflow-hidden rounded-3xl border border-border/70 bg-card shadow-[0_16px_50px_-35px_rgba(8,27,63,0.35)]">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border/70 px-5 py-5 sm:px-7">
            <div><div className="flex items-center gap-2"><span className="grid h-9 w-9 place-items-center rounded-xl bg-primary/8 text-primary"><CalendarDays className="h-4 w-4"/></span><h2 className="font-display text-lg font-extrabold tracking-tight text-foreground">{t("Your Exam Results", "তোমার পরীক্ষার ফলাফল")}</h2></div><p className="mt-1 text-xs text-muted-foreground">{t("A history of your learning progress", "তোমার শেখার অগ্রগতির ইতিহাস")}</p></div>
            <Link to="/subjects" search={{ s: undefined }} className={btn}>{t("Take an Exam", "পরীক্ষা দাও)}<ArrowUpRight className="h-4 w-4"/></Link>
          </div>
          <div className="p-5 sm:px-7 sm:py-3">
            {isLoading ? (
              <div className="space-y-3 py-3">{[1,2,3].map(i=><div key={i} className="h-16 animate-pulse rounded-xl bg-muted"/>)}</div>
            ) : error ? (
              <p className="my-3 rounded-xl border border-destructive/20 bg-destructive/5 p-4 text-sm text-destructive">{t("Could not load results. Please refresh.", "ফলাফল আনা যায়নি। আবার চেষ্টা করো।")}</p>
            ) : attempts.length === 0 ? (
              <div className="py-12 text-center"><span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-primary/8 text-primary"><BookOpen className="h-7 w-7"/></span><p className="mt-4 font-bold text-foreground">{t("Your learning journey starts here", "তোমার শেখার যাত্রা এখান থেকে শুরু")}</p><p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">{t("You have not completed any MCQ exam yet. Your results will appear here after you submit an exam.", "তুমি এখনো কোনো MCQ পরীক্ষা দাওনি। পরীক্ষা জমা দিলে ফলাফল এখানে দেখা যাবে।")}</p><Link to="/subjects" search={{ s: undefined }} className={btn+" mt-5"}>{t("Find your first exam", "প্রথম পরীক্ষা শুরু করো")}<ArrowUpRight className="h-4 w-4"/></Link></div>
            ) : (
              <div className="divide-y divide-border/70">
                {attempts.map((a) => {
                  const percent = a.total ? Math.round((Number(a.score) / Number(a.total)) * 100) : 0;
                  return (
                    <div key={a.id} className="flex flex-col gap-3 py-4 transition sm:flex-row sm:items-center sm:justify-between">
                      <div className="flex min-w-0 items-center gap-3"><span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${a.live ? "bg-blue-50 text-blue-700" : "bg-emerald-50 text-emerald-700"}`}>{a.live ? <Trophy className="h-5 w-5"/> : <BookOpen className="h-5 w-5"/>}</span><div className="min-w-0"><div className="truncate text-sm font-bold text-foreground">{a.live ? a.title : subjectName(a.subject, lang)+" · Practice MCQ"}</div><div className="mt-1 text-xs text-muted-foreground">{new Date(a.created_at).toLocaleString(lang === "bn" ? "bn-BD" : "en-US")}</div></div></div>
                      <div className="flex items-center justify-between gap-4 sm:justify-end"><div className="min-w-[100px] text-right"><div className="font-display text-base font-extrabold text-foreground">{a.live ? Number(a.score) : a.correct}<span className="text-muted-foreground">/{a.total}</span></div><div className="mt-1 h-1.5 w-24 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-emerald-500" style={{width:`${Math.min(100,Math.max(0,percent))}%`}}/></div></div><span className={`rounded-full px-2.5 py-1 text-xs font-bold ${percent>=80?"bg-emerald-50 text-emerald-700":percent>=50?"bg-amber-50 text-amber-700":"bg-rose-50 text-rose-700"}`}>{percent}%</span><Link to="/result" search={{ id: a.id, live: a.live }} className="inline-flex items-center gap-1 text-sm font-bold text-primary hover:underline">{t("Details", "বিস্তারিত")}<ArrowUpRight className="h-3.5 w-3.5"/></Link></div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
