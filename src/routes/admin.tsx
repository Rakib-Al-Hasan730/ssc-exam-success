import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useLang } from "@/lib/i18n";
import { subjects, subjectName } from "@/lib/data";
import { RequireAuth } from "@/hooks/use-auth";
import { PageTitle, card, input, btn, btnLight, meta } from "@/components/site-shell";

export const Route = createFileRoute("/admin")({
  head: () => meta("Admin Dashboard", "Manage students, MCQ and CQ questions and submissions."),
  component: () => <RequireAuth admin><Admin /></RequireAuth>,
});

function Admin() {
  const { t, lang } = useLang();
  const qc = useQueryClient();
  const [tab, setTab] = useState<"mcq" | "cq" | "students" | "submissions">("mcq");
  const [subject, setSubject] = useState("physics");
  const [busy, setBusy] = useState(false);
  const [correct, setCorrect] = useState("0");
  const { data, isLoading, error } = useQuery({
    queryKey: ["admin-overview"],
    queryFn: async () => {
      const [students, mcq, cq, attempts, submissions, profiles, questions] = await Promise.all([
        supabase.from("user_roles").select("user_id", { count: "exact", head: true }).eq("role", "student"),
        supabase.from("mcq_questions").select("id", { count: "exact", head: true }),
        supabase.from("cq_questions").select("id", { count: "exact", head: true }),
        supabase.from("exam_attempts").select("id", { count: "exact", head: true }),
        supabase.from("cq_submissions").select("id, subject, user_id, file_paths, created_at, status, marks, feedback").order("created_at", { ascending: false }).limit(50),
        supabase.from("profiles").select("id, full_name, mobile, school, student_group, created_at").order("created_at", { ascending: false }).limit(100),
        supabase.from("mcq_questions").select("id, subject, question, options, created_at").order("created_at", { ascending: false }).limit(100),
      ]);
      const failure = students.error ?? mcq.error ?? cq.error ?? attempts.error ?? submissions.error ?? profiles.error ?? questions.error;
      if (failure) throw failure;
      return { students: students.count ?? 0, mcq: mcq.count ?? 0, cq: cq.count ?? 0, attempts: attempts.count ?? 0, submissions: submissions.data ?? [], profiles: profiles.data ?? [], questions: questions.data ?? [] };
    },
  });
  const refresh = () => qc.invalidateQueries({ queryKey: ["admin-overview"] });
  const addMcq = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const question = String(f.get("question") ?? "").trim();
    const options = [1,2,3,4].map((n) => String(f.get("o"+n) ?? "").trim());
    if (!question || options.some((x) => !x)) return toast.error(t("Fill in the question and all four options.", "প্রশ্ন ও চারটি অপশন পূরণ করো।"));
    setBusy(true);
    const { data: row, error } = await supabase.from("mcq_questions").insert({ subject, question, options }).select("id").single();
    if (!error && row) {
      const answer = await supabase.from("mcq_answers").insert({ question_id: row.id, correct: Number(correct) });
      if (answer.error) {
        await supabase.from("mcq_questions").delete().eq("id", row.id);
        setBusy(false); return toast.error(answer.error.message);
      }
    }
    setBusy(false);
    if (error) return toast.error(error.message);
    form.reset(); setCorrect("0"); toast.success(t("MCQ question added.", "MCQ প্রশ্ন যোগ হয়েছে।")); refresh();
  };
  const addCq = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const stem = String(f.get("stem") ?? "").trim();
    const parts = [1,2,3,4].map((n) => String(f.get("p"+n) ?? "").trim()).filter(Boolean);
    if (!stem || !parts.length) return toast.error(t("Enter a question and at least one part.", "প্রশ্ন ও অন্তত একটি অংশ লিখো।"));
    setBusy(true);
    const { error } = await supabase.from("cq_questions").insert({ subject, stem, parts });
    setBusy(false);
    if (error) return toast.error(error.message);
    form.reset(); toast.success(t("CQ question added.", "CQ প্রশ্ন যোগ হয়েছে।")); refresh();
  };
  const gradeSubmission = async (id: string, form: HTMLFormElement) => {
    const fd = new FormData(form);
    const rawMarks = String(fd.get("marks") ?? "").trim();
    const marks = rawMarks === "" ? null : Number(rawMarks);
    const feedback = String(fd.get("feedback") ?? "").trim();
    if (marks !== null && (!Number.isFinite(marks) || marks < 0 || marks > 100)) return toast.error(t("Marks must be between 0 and 100.", "নম্বর ০ থেকে ১০০-এর মধ্যে হতে হবে।"));
    const { error } = await supabase.from("cq_submissions").update({ status: "graded", marks, feedback }).eq("id", id);
    if (error) return toast.error(error.message);
    toast.success(t("CQ evaluation saved.", "CQ মূল্যায়ন সংরক্ষিত হয়েছে।"));
    refresh();
  };
  const removeMcq = async (id: string) => {
    if (!confirm(t("Delete this MCQ question?", "এই MCQ প্রশ্নটি মুছে ফেলবে?"))) return;
    const { error } = await supabase.from("mcq_questions").delete().eq("id", id);
    if (error) toast.error(error.message); else { toast.success(t("Question deleted.", "প্রশ্ন মুছে ফেলা হয়েছে।")); refresh(); }
  };
  const stats = [[t("Students", "শিক্ষার্থী"), data?.students], [t("MCQ Questions", "MCQ প্রশ্ন"), data?.mcq], [t("CQ Questions", "CQ প্রশ্ন"), data?.cq], [t("Exam Attempts", "পরীক্ষা"), data?.attempts]] as const;
  return <>
    <PageTitle title={t("Admin Dashboard", "অ্যাডমিন ড্যাশবোর্ড")} sub={t("Manage your exam portal", "পরীক্ষার পোর্টাল পরিচালনা করো")} />
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8">
      {error && <p className="rounded-md border border-destructive p-3 text-sm text-destructive">{t("Could not load admin data: ", "অ্যাডমিন তথ্য আনা যায়নি: ")}{error.message}</p>}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">{stats.map(([label,value]) => <div key={label} className={card}><div className="text-xs text-muted-foreground">{label}</div><div className="mt-1 text-3xl font-bold text-primary">{isLoading ? "…" : value ?? "—"}</div></div>)}</div>
      <div className="flex flex-wrap gap-2">
        {(["mcq","cq","students","submissions"] as const).map((x) => <button key={x} onClick={() => setTab(x)} className={tab===x ? btn : btnLight}>{x==="mcq"?"MCQ":x==="cq"?"CQ":x==="students"?t("Students","শিক্ষার্থী"):t("CQ Submissions","CQ জমা")}</button>)}
      </div>
      <div className={card}>
        <label className="mb-2 block text-sm font-semibold">{t("Subject", "বিষয়")}</label>
        <select className={input} value={subject} onChange={(e)=>setSubject(e.target.value)}>{subjects.map(s=><option key={s.id} value={s.id}>{lang==="bn"?s.bn:s.en}</option>)}</select>
      </div>
      {tab==="mcq" && <>
        <form onSubmit={addMcq} className={card+" grid gap-3"}>
          <h2 className="font-semibold text-primary">{t("Add MCQ Question","MCQ প্রশ্ন যোগ করো")}</h2>
          <textarea name="question" required rows={3} className={input} placeholder={t("Question text","প্রশ্ন লিখো")} />
          {[1,2,3,4].map(n=><input key={n} name={"o"+n} required className={input} placeholder={t("Option ","অপশন ")+n}/>)}
          <label className="text-sm font-semibold">{t("Correct option","সঠিক উত্তর")}</label>
          <select className={input} value={correct} onChange={e=>setCorrect(e.target.value)}>{[0,1,2,3].map((n)=><option key={n} value={n}>{t("Option ","অপশন ")+(n+1)}</option>)}</select>
          <button disabled={busy} className={btn}>{busy?t("Saving…","সংরক্ষণ হচ্ছে…"):t("Save MCQ","MCQ সংরক্ষণ")}</button>
        </form>
        <div className={card}><h2 className="font-semibold text-primary">{t("MCQ Question Bank","MCQ প্রশ্নভান্ডার")}</h2>{data?.questions.filter(q=>q.subject===subject).map((q,i)=><div key={q.id} className="flex items-start justify-between gap-3 border-b py-3 text-sm"><div><b>{i+1}. {q.question}</b><ol className="mt-1 list-inside list-[upper-alpha]">{q.options.map((o,j)=><li key={j}>{o}</li>)}</ol></div><button className="text-destructive underline" onClick={()=>void removeMcq(q.id)}>{t("Delete","মুছুন")}</button></div>)}{!data?.questions.some(q=>q.subject===subject)&&<p className="mt-3 text-sm text-muted-foreground">{t("No questions for this subject.","এই বিষয়ে প্রশ্ন নেই।")}</p>}</div>
      </>}
      {tab==="cq" && <form onSubmit={addCq} className={card+" grid gap-3"}><h2 className="font-semibold text-primary">{t("Add Creative Question","সৃজনশীল প্রশ্ন যোগ করো")}</h2><textarea name="stem" required rows={4} className={input} placeholder={t("Question stem / stimulus","উদ্দীপক লিখো")}/>{[1,2,3,4].map(n=><input key={n} name={"p"+n} className={input} placeholder={"("+String.fromCharCode(96+n)+") "+t("Question part","প্রশ্নের অংশ")}/>) }<button disabled={busy} className={btn}>{busy?t("Saving…","সংরক্ষণ হচ্ছে…"):t("Save CQ","CQ সংরক্ষণ")}</button></form>}
      {tab==="students" && <div className={card}><h2 className="font-semibold text-primary">{t("Registered Students","নিবন্ধিত শিক্ষার্থী")}</h2>{data?.profiles.map(p=><div key={p.id} className="border-b py-3 text-sm"><div className="font-semibold">{p.full_name||t("Name not provided","নাম নেই")}</div><div>{p.mobile}</div><div className="text-xs text-muted-foreground">{[p.school,p.student_group].filter(Boolean).join(" · ")||p.id}</div></div>)}{!data?.profiles.length&&<p className="mt-3 text-sm text-muted-foreground">{t("No student profiles found.","কোনো শিক্ষার্থী পাওয়া যায়নি।")}</p>}</div>}
      {tab==="submissions" && <div className={card}><h2 className="font-semibold text-primary">{t("Recent CQ Submissions","সাম্প্রতিক CQ জমা")}</h2>{data?.submissions.map(s=><div key={s.id} className="border-b py-4 text-sm"><b>{subjectName(s.subject,lang)}</b><div className="break-all text-xs text-muted-foreground">{s.user_id}</div><div className="text-xs text-muted-foreground">{new Date(s.created_at).toLocaleString()}</div><div className="mt-1">{s.file_paths.length} {t("file(s)","টি ফাইল")} · {s.status==="graded"?t("Graded","মূল্যায়িত"):t("Pending","অপেক্ষমাণ")}</div>{s.file_paths.map(path=><button key={path} className="mr-3 mt-2 text-accent underline" onClick={async()=>{const {data,error}=await supabase.storage.from("cq-answers").createSignedUrl(path,300);if(error)toast.error(error.message);else if(data?.signedUrl)window.open(data.signedUrl,"_blank","noopener,noreferrer");}}>{t("Open file","ফাইল খুলুন")}</button>)}<form className="mt-3 grid gap-2 sm:grid-cols-2" onSubmit={e=>{e.preventDefault();void gradeSubmission(s.id,e.currentTarget);}}><input name="marks" type="number" min="0" max="100" step="0.5" defaultValue={s.marks ?? ""} className={input} placeholder={t("Marks / 100","নম্বর / ১০০")}/><input name="feedback" defaultValue={s.feedback} className={input} placeholder={t("Teacher feedback","শিক্ষকের মন্তব্য")}/><button className={btn+" sm:col-span-2"}>{t("Save Evaluation","মূল্যায়ন সংরক্ষণ")}</button></form></div>)}{!data?.submissions.length&&<p className="mt-3 text-sm text-muted-foreground">{t("No CQ submissions yet.","এখনো কোনো CQ জমা নেই।")}</p>}</div>}
    </div>
  </>;
}
