import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useLang } from "@/lib/i18n";
import { subjects, subjectName } from "@/lib/data";
import { RequireAuth } from "@/hooks/use-auth";
import { card as baseCard, input, btn, btnLight, meta } from "@/components/site-shell";

export const Route = createFileRoute("/admin")({
  head: () => meta("Admin Dashboard", "Manage students, MCQ and CQ questions and submissions."),
  component: () => <RequireAuth admin><Admin /></RequireAuth>,
});


type ParsedMcq = { number: number; question: string; options: string[]; correct: number; error?: string };

function parseBulkMcq(source: string): ParsedMcq[] {
  const lines = source.replace(/\r/g, "").split("\n");
  const starts: number[] = [];
  lines.forEach((line, index) => {
    if (/^\s*(?:Q(?:uestion)?\s*)?\d+\s*[.)।:-]\s*\S/i.test(line)) starts.push(index);
  });
  if (!starts.length) return [];
  const blocks = starts.map((start, i) => lines.slice(start, starts[i + 1] ?? lines.length));
  return blocks.map((block, index) => {
    const first = block[0].match(/^\s*(?:Q(?:uestion)?\s*)?(\d+)\s*[.)।:-]\s*(.*)$/i);
    const number = Number(first?.[1] ?? index + 1);
    const questionLines = first?.[2] ? [first[2]] : [];
    const optionMap = new Map<string, string>();
    let answerToken = "";
    let readingOptions = false;
    for (const raw of block.slice(1).concat(block[0].includes("\n") ? [] : [])) {
      const line = raw.trim();
      if (!line) continue;
      const answer = line.match(/^(?:answer|ans|correct(?:\s+answer)?|সঠিক\s*উত্তর|উত্তর)\s*[:：-]?\s*([A-Dকখগঘ1-4])\s*$/i);
      if (answer) { answerToken = answer[1].toUpperCase(); continue; }
      const option = line.match(/^([A-Dকখগঘ])\s*[).:：-]\s*(.+)$/i);
      if (option) {
        readingOptions = true;
        optionMap.set(option[1].toUpperCase(), option[2].trim());
      } else if (!readingOptions && !/^(?:answer|ans|correct|সঠিক|উত্তর)/i.test(line)) {
        questionLines.push(line);
      } else if (readingOptions && optionMap.size) {
        const last = Array.from(optionMap.keys()).pop()!;
        optionMap.set(last, optionMap.get(last) + " " + line);
      }
    }
    const labels = ["A","B","C","D"];
    const bnLabels = ["ক","খ","গ","ঘ"];
    const keys = labels.every(k => optionMap.has(k)) ? labels : bnLabels;
    const options = keys.map(k => optionMap.get(k) ?? "");
    const answerIndex = [...labels, ...bnLabels, "1","2","3","4"].indexOf(answerToken);
    const correct = answerIndex < 4 ? answerIndex : answerIndex < 8 ? answerIndex - 4 : answerIndex - 8;
    const question = questionLines.join(" ").trim();
    let error = "";
    if (!question) error = "প্রশ্ন পাওয়া যায়নি";
    else if (optionMap.size !== 4 || options.some(x => !x)) error = "A-D / ক-ঘ চারটি Option পাওয়া যায়নি";
    else if (!answerToken || answerIndex < 0) error = "সঠিক Answer পাওয়া যায়নি";
    return { number, question, options, correct, error: error || undefined };
  });
}


function Admin() {
  const card = baseCard + " rounded-2xl border border-border/70 bg-card shadow-sm transition-shadow hover:shadow-md";
  const { t, lang } = useLang();
  const qc = useQueryClient();
  const [tab, setTab] = useState<"mcq" | "cq" | "students" | "submissions" | "chapters" | "live">("mcq");
  const [subject, setSubject] = useState("chemistry");
  const [busy, setBusy] = useState(false);
  const [correct, setCorrect] = useState("0");
  const [chapterId, setChapterId] = useState("");
  const [chapterBulkText, setChapterBulkText] = useState("");
  const [examTitle, setExamTitle] = useState("");
  const [examStart, setExamStart] = useState("");
  const [examEnd, setExamEnd] = useState("");
  const [examDuration, setExamDuration] = useState("30");
  const [examQuestionCount, setExamQuestionCount] = useState("30");
  const [negativeMark, setNegativeMark] = useState("0");
  const [bulkText, setBulkText] = useState("");
  const [bulkChecked, setBulkChecked] = useState(false);
  const parsedBulk = useMemo(() => parseBulkMcq(bulkText), [bulkText]);
  const validBulk = parsedBulk.filter(q => !q.error);
  const bulkErrors = parsedBulk.filter(q => q.error);
  const { data, isLoading, error } = useQuery({
    queryKey: ["admin-overview"],
    queryFn: async () => {
      const [students, mcq, cq, attempts, submissions, profiles, questions, chapters, liveExams] = await Promise.all([
        supabase.from("user_roles").select("user_id", { count: "exact", head: true }).eq("role", "student"),
        supabase.from("mcq_questions").select("id", { count: "exact", head: true }),
        supabase.from("cq_questions").select("id", { count: "exact", head: true }),
        supabase.from("exam_attempts").select("id", { count: "exact", head: true }),
        supabase.from("cq_submissions").select("id, subject, user_id, file_paths, created_at, status, marks, feedback").order("created_at", { ascending: false }).limit(50),
        supabase.from("profiles").select("id, full_name, mobile, school, student_group, created_at").order("created_at", { ascending: false }).limit(100),
        supabase.from("mcq_questions").select("id, subject, question, options, chapter_id, created_at").order("created_at", { ascending: false }).limit(500),
        supabase.from("chapters").select("id, subject, chapter_no, title, title_bn").order("chapter_no"),
        supabase.from("live_exams").select("id, title, subject, duration_minutes, starts_at, ends_at, status, negative_mark").order("starts_at", { ascending: false }).limit(50),
      ]);
      const failure = students.error ?? mcq.error ?? cq.error ?? attempts.error ?? submissions.error ?? profiles.error ?? questions.error ?? chapters.error ?? liveExams.error;
      if (failure) throw failure;
      return { students: students.count ?? 0, mcq: mcq.count ?? 0, cq: cq.count ?? 0, attempts: attempts.count ?? 0, submissions: submissions.data ?? [], profiles: profiles.data ?? [], questions: questions.data ?? [], chapters: chapters.data ?? [], liveExams: liveExams.data ?? [] };
    },
  });
  const refresh = () => qc.invalidateQueries({ queryKey: ["admin-overview"] });
  const addMcq = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const question = String(f.get("question") ?? "").trim();
    const options = [1,2,3,4].map((n) => String(f.get("o"+n) ?? "").trim());
    if (!chapterId || chapterId === "__all__") return toast.error("MCQ যোগ করার জন্য নির্দিষ্ট Chapter নির্বাচন করো।");
    if (!question || options.some((x) => !x)) return toast.error(t("Fill in the question and all four options.", "প্রশ্ন ও চারটি অপশন পূরণ করো।"));
    setBusy(true);
    const explanation = String(f.get("explanation") ?? "").trim();
    const { data: row, error } = await supabase.from("mcq_questions").insert({ subject, question, options, explanation, chapter_id: chapterId }).select("id").single();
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

  const importBulkMcq = async () => {
    if (!bulkText.trim()) return toast.error("আগে MCQ text paste করো।");
    if (!chapterId || chapterId === "__all__") return toast.error("Bulk MCQ Import-এর আগে নির্দিষ্ট Chapter নির্বাচন করো।");
    if (!bulkChecked) return toast.error("আগে Preview করে প্রশ্নগুলো যাচাই করো।");
    if (!parsedBulk.length) return toast.error("প্রশ্নের নম্বরসহ format পাওয়া যায়নি।");
    if (bulkErrors.length) return toast.error(`${bulkErrors.length}টি প্রশ্নে ভুল আছে। সেগুলো ঠিক করে আবার Preview করো।`);
    if (parsedBulk.length > 500) return toast.error("একবারে সর্বোচ্চ ৫০০টি প্রশ্ন Import করা যাবে।");
    const normalized = parsedBulk.map(q => q.question.toLocaleLowerCase().replace(/\s+/g, " ").trim());
    if (new Set(normalized).size !== normalized.length) return toast.error("Paste করা তালিকায় duplicate প্রশ্ন আছে।");
    setBusy(true);
    try {
      const { data: existing, error: readError } = await supabase.from("mcq_questions").select("question").eq("subject", subject);
      if (readError) throw readError;
      const existingSet = new Set((existing ?? []).map(q => q.question.toLocaleLowerCase().replace(/\s+/g, " ").trim()));
      const duplicates = parsedBulk.filter(q => existingSet.has(q.question.toLocaleLowerCase().replace(/\s+/g, " ").trim()));
      if (duplicates.length) throw new Error(`${duplicates.length}টি প্রশ্ন এই Subject-এ আগে থেকেই আছে। Duplicate বাদ দিয়ে Import করো।`);
      const { data: inserted, error: insertError } = await supabase.from("mcq_questions")
        .insert(parsedBulk.map(q => ({ subject, chapter_id: chapterId, question: q.question, options: q.options })))
        .select("id, question");
      if (insertError) throw insertError;
      if (!inserted || inserted.length !== parsedBulk.length) throw new Error("সব প্রশ্ন Save হয়েছে কি না নিশ্চিত হওয়া যায়নি।");
      const answerRows = inserted.map(row => ({ question_id: row.id, correct: parsedBulk.find(q => q.question === row.question)!.correct }));
      const { error: answerError } = await supabase.from("mcq_answers").insert(answerRows);
      if (answerError) {
        await supabase.from("mcq_questions").delete().in("id", inserted.map(row => row.id));
        throw answerError;
      }
      toast.success(`${inserted.length}টি MCQ সফলভাবে Import হয়েছে।`);
      setBulkText(""); setBulkChecked(false); refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Import করা যায়নি।");
    } finally { setBusy(false); }
  };

  const addChapter = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const title = String(f.get("title") ?? "").trim();
    const title_bn = String(f.get("title_bn") ?? "").trim();
    if (!title) return toast.error("Chapter title লিখো।");
    setBusy(true);
    const existing = data?.chapters.filter(ch => ch.subject === subject) ?? [];
    const chapter_no = Math.max(0, ...existing.map(ch => ch.chapter_no)) + 1;
    const { error } = await supabase.from("chapters").insert({ subject, chapter_no, title, title_bn });
    setBusy(false);
    if (error) return toast.error(error.message);
    form.reset(); toast.success("Chapter তৈরি হয়েছে।"); refresh();
  };

  const importChapters = async () => {
    const rows = chapterBulkText.split("\n").map(line => line.trim()).filter(Boolean).map(line => line.split("|").map(part => part.trim()));
    if (!rows.length) return toast.error("Chapter list paste করো।");
    const parsed = rows.map(row => /^\d+$/.test(row[0]) ? { title: row[1] ?? "", title_bn: row[2] ?? "" } : { title: row[0] ?? "", title_bn: row[1] ?? "" });
    if (parsed.some(row => !row.title)) return toast.error("প্রতি লাইনে English chapter title লিখো। বাংলা নাম ঐচ্ছিক।");
    const existing = data?.chapters.filter(ch => ch.subject === subject) ?? [];
    const existingTitles = new Set(existing.map(ch => ch.title.trim().toLocaleLowerCase()));
    const incoming = parsed.filter(row => !existingTitles.has(row.title.trim().toLocaleLowerCase()));
    if (!incoming.length) return toast.error("সব Chapter আগেই যোগ করা আছে।");
    if (incoming.length !== parsed.length) toast.message(`${parsed.length - incoming.length}টি duplicate Chapter বাদ দেওয়া হয়েছে।`);
    setBusy(true);
    const nextNo = Math.max(0, ...existing.map(ch => ch.chapter_no)) + 1;
    const payload = incoming.map((row, i) => ({ subject, chapter_no: nextNo + i, title: row.title, title_bn: row.title_bn })); 
    const { error } = await supabase.from("chapters").insert(payload);
    setBusy(false);
    if (error) return toast.error(error.message);
    setChapterBulkText(""); toast.success(`${payload.length}টি Chapter যোগ হয়েছে।`); refresh();
  };

  const createLiveExam = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!chapterId) return toast.error("Live Exam-এর জন্য Chapter নির্বাচন করো।");
    if (!examTitle.trim() || !examStart || !examEnd) return toast.error("Exam name, start ও end time দিতে হবে।");
    const startsAt = new Date(examStart);
    const endsAt = new Date(examEnd);
    if (!(endsAt > startsAt)) return toast.error("End time অবশ্যই Start time-এর পরে হতে হবে।");
    setBusy(true);
    try {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) throw new Error("Admin session পাওয়া যায়নি।");
      let poolQuery = supabase.from("mcq_questions").select("id").eq("subject", subject);
      if (chapterId !== "__all__") poolQuery = poolQuery.eq("chapter_id", chapterId);
      const { data: pool, error: poolError } = await poolQuery.limit(1000);
      if (poolError) throw poolError;
      const poolIds = (pool ?? []).map(q => q.id);
      const { data: answerKeys, error: answerError } = poolIds.length
        ? await supabase.from("mcq_answers").select("question_id").in("question_id", poolIds)
        : { data: [], error: null };
      if (answerError) throw answerError;
      const answerable = new Set((answerKeys ?? []).map(row => row.question_id));
      const selected = [...(pool ?? []).filter(q => answerable.has(q.id))].sort(() => Math.random() - 0.5).slice(0, Number(examQuestionCount));
      if (selected.length < Number(examQuestionCount)) throw new Error(`নির্বাচিত Chapter/Subject-এ মাত্র ${selected.length}টি উত্তরসহ প্রশ্ন আছে।`);
      const { data: exam, error: examError } = await supabase.from("live_exams").insert({
        title: examTitle.trim(), subject, duration_minutes: Number(examDuration),
        starts_at: startsAt.toISOString(), ends_at: endsAt.toISOString(),
        negative_mark: Number(negativeMark), status: "draft", created_by: auth.user.id,
      }).select("id").single();
      if (examError) throw examError;
      const { error: linkError } = await supabase.from("live_exam_questions").insert(
        selected.map((q, i) => ({ exam_id: exam.id, question_id: q.id, position: i + 1, points: 1 }))
      );
      if (linkError) throw linkError;
      const { error: publishError } = await supabase.from("live_exams").update({ status: "published" }).eq("id", exam.id);
      if (publishError) throw publishError;
      toast.success("Live Exam schedule ও publish হয়েছে।");
      setExamTitle(""); setExamStart(""); setExamEnd(""); refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Live Exam তৈরি করা যায়নি।");
    } finally { setBusy(false); }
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
    <div className="min-h-screen bg-slate-50/80 dark:bg-slate-950">
    <div className="mx-auto max-w-7xl space-y-7 px-4 py-7 sm:px-6 lg:px-8">
      <header className="relative isolate overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#081B3F] via-[#12306E] to-[#1D4ED8] px-6 py-8 text-white shadow-xl shadow-blue-950/15 sm:px-9 sm:py-10">
        <div className="pointer-events-none absolute -right-16 -top-28 -z-10 h-80 w-80 rounded-full border-[36px] border-white/5" />
        <div className="pointer-events-none absolute -bottom-32 right-1/3 -z-10 h-64 w-64 rounded-full bg-cyan-300/10 blur-3xl" />
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
          <div>
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold tracking-wide text-cyan-100"><span className="h-2 w-2 rounded-full bg-emerald-400" /> ADMIN CONTROL CENTER</div>
            <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{t("Admin Dashboard", "অ্যাডমিন ড্যাশবোর্ড")}</h1>
            <p className="mt-2 max-w-xl text-sm leading-6 text-blue-100 sm:text-base">{t("Manage students, question banks and examinations from one workspace.", "এক জায়গা থেকেই শিক্ষার্থী, প্রশ্নভান্ডার ও পরীক্ষা পরিচালনা করো।")}</p>
          </div>
          <div className="rounded-2xl border border-white/15 bg-white/10 px-4 py-3 backdrop-blur"><div className="text-xs text-blue-100">WORKSPACE</div><div className="mt-1 font-semibold">SSC Exam Success</div></div>
        </div>
      </header>
      {error && <p className="rounded-md border border-destructive p-3 text-sm text-destructive">{t("Could not load admin data: ", "অ্যাডমিন তথ্য আনা যায়নি: ")}{error.message}</p>}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{stats.map(([label,value],i) => <div key={label} className={card+" relative overflow-hidden p-5"}><div className="flex items-center justify-between gap-2"><div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{label}</div><span className="grid h-9 w-9 place-items-center rounded-xl bg-blue-50 text-lg text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">{["♙","▦","✎","◷"][i]}</span></div><div className="mt-3 text-3xl font-extrabold tracking-tight text-foreground tabular-nums">{isLoading ? "…" : value ?? "—"}</div><div className="mt-1 text-xs text-muted-foreground">Live portal overview</div></div>)}</div>
      <div className="flex gap-2 overflow-x-auto rounded-2xl border border-border/70 bg-card p-2 shadow-sm">
        {(["mcq","chapters","live","cq","students","submissions"] as const).map((x) => <button key={x} onClick={() => { if (x !== "live" && chapterId === "__all__") setChapterId(""); setTab(x); }} className={(tab===x ? btn : btnLight)+" shrink-0 rounded-xl px-4 py-2.5"}>{x==="mcq"?"MCQ":x==="chapters"?"Chapters":x==="live"?"Live Exams":x==="cq"?"CQ":x==="students"?t("Students","শিক্ষার্থী"):t("CQ Submissions","CQ জমা")}</button>)}
      </div>
      <div className={card+" grid gap-2 p-5 sm:grid-cols-[180px_1fr] sm:items-center"}>
        <label className="block text-sm font-bold">{t("Subject", "বিষয়")}</label>
        <select className={input} value={subject} onChange={(e)=>{setSubject(e.target.value);setChapterId("");}}>{subjects.map(s=><option key={s.id} value={s.id}>{lang==="bn"?s.bn:s.en}</option>)}</select>
      </div>
      {(tab==="mcq" || tab==="live") && <div className={card+" grid gap-3 p-5"}><label className="text-sm font-bold">Chapter নির্বাচন</label><select className={input} value={chapterId} onChange={e=>setChapterId(e.target.value)}><option value="">Chapter নির্বাচন করো</option>{tab==="live" && <option value="__all__">সব Chapter · Mixed Exam</option>}{data?.chapters.filter(ch=>ch.subject===subject).map(ch=><option key={ch.id} value={ch.id}>Chapter {ch.chapter_no} · {ch.title_bn || ch.title}</option>)}</select><p className="text-xs text-muted-foreground">প্রথমে Chapters ট্যাব থেকে Chapter তৈরি করো। MCQ Import ও Live Exam এই Chapter-এ যুক্ত হবে।</p></div>}
      {tab==="mcq" && <>

        <section className={card+" grid gap-4 p-5 sm:p-6"}>
          <div><h2 className="font-semibold text-primary">Bulk Add MCQ</h2><p className="mt-1 text-sm text-muted-foreground">একবারে অনেক প্রশ্ন, Option ও Answer Paste করে Import করো। প্রতি প্রশ্নের শুরুতে নম্বর, Option আলাদা লাইনে এবং Answer লিখবে।</p></div>
          <div className="rounded-md bg-muted p-3 text-xs leading-6 whitespace-pre-wrap">{`1. What is the unit of force?\nA) Joule\nB) Newton\nC) Watt\nD) Pascal\nAnswer: B\n\n2. What is the speed of light?\nA) 3×10⁸ m/s\nB) 3×10⁶ m/s\nC) 300 m/s\nD) 1500 m/s\nAnswer: A`}</div>
          <textarea value={bulkText} onChange={e=>{setBulkText(e.target.value);setBulkChecked(false);}} rows={12} className={input+" font-mono text-sm"} placeholder="এখানে ৪০/১০০/৫০০টি MCQ paste করো..." />
          <div className="flex flex-wrap items-center gap-3 text-sm"><span>{parsedBulk.length}টি প্রশ্ন শনাক্ত</span><span className="text-emerald-600">{validBulk.length}টি ঠিক</span>{bulkErrors.length>0&&<span className="text-destructive">{bulkErrors.length}টিতে ভুল</span>}</div>
          <button type="button" className={btnLight} onClick={()=>{if(!bulkText.trim())return toast.error("আগে প্রশ্ন Paste করো।");setBulkChecked(true);toast.success("Preview তৈরি হয়েছে। নিচে যাচাই করো।");}}>Preview & Validate</button>
          {bulkChecked && <div className="max-h-96 space-y-3 overflow-auto rounded-md border p-3">
            {parsedBulk.map((q,i)=><div key={i} className="border-b pb-3 text-sm last:border-0">
              <div className="flex items-start justify-between gap-2"><b>{q.number}. {q.question || "(প্রশ্ন পাওয়া যায়নি)"}</b>{q.error?<span className="text-xs text-destructive">{q.error}</span>:<span className="text-xs text-emerald-600">Answer: {["A","B","C","D"][q.correct]}</span>}</div>
              <ol className="mt-1 list-inside list-[upper-alpha]">{q.options.map((o,j)=><li key={j}>{o || "—"}</li>)}</ol>
            </div>)}
          </div>}
          <button type="button" disabled={busy||!bulkChecked||!parsedBulk.length||!!bulkErrors.length} className={btn} onClick={()=>void importBulkMcq()}>{busy?"Import হচ্ছে…":`Import ${parsedBulk.length}টি MCQ`}</button>
          <p className="text-xs text-muted-foreground">সতর্কতা: Answer তোমার দেওয়া Text থেকে নেওয়া হবে; AI নিজে উত্তর অনুমান করবে না। Import-এর আগে Preview যাচাই করো। প্রতি প্রশ্নের জন্য A-D বা ক-ঘ চারটি Option আবশ্যক।</p>
        </section>
        <form onSubmit={addMcq} className={card+" grid gap-3"}>
          <h2 className="font-semibold text-primary">{t("Add MCQ Question","MCQ প্রশ্ন যোগ করো")}</h2><label className="text-sm font-semibold">Chapter</label><select className={input} value={chapterId} onChange={e=>setChapterId(e.target.value)}><option value="">Chapter নির্বাচন করো</option>{data?.chapters.filter(ch=>ch.subject===subject).map(ch=><option key={ch.id} value={ch.id}>Chapter {ch.chapter_no} · {ch.title_bn || ch.title}</option>)}</select>
          <textarea name="question" required rows={3} className={input} placeholder={t("Question text","প্রশ্ন লিখো")} /><textarea name="explanation" rows={2} className={input} placeholder="ব্যাখ্যা (ঐচ্ছিক)"/>
          {[1,2,3,4].map(n=><input key={n} name={"o"+n} required className={input} placeholder={t("Option ","অপশন ")+n}/>)}
          <label className="text-sm font-semibold">{t("Correct option","সঠিক উত্তর")}</label>
          <select className={input} value={correct} onChange={e=>setCorrect(e.target.value)}>{[0,1,2,3].map((n)=><option key={n} value={n}>{t("Option ","অপশন ")+(n+1)}</option>)}</select>
          <button disabled={busy} className={btn}>{busy?t("Saving…","সংরক্ষণ হচ্ছে…"):t("Save MCQ","MCQ সংরক্ষণ")}</button>
        </form>
        <div className={card+" p-5 sm:p-6"}><h2 className="font-semibold text-primary">{t("MCQ Question Bank","MCQ প্রশ্নভান্ডার")}</h2>{data?.questions.filter(q=>q.subject===subject).map((q,i)=><div key={q.id} className="flex items-start justify-between gap-3 border-b py-3 text-sm"><div><b>{i+1}. {q.question}</b><ol className="mt-1 list-inside list-[upper-alpha]">{q.options.map((o,j)=><li key={j}>{o}</li>)}</ol></div><button className="text-destructive underline" onClick={()=>void removeMcq(q.id)}>{t("Delete","মুছুন")}</button></div>)}{!data?.questions.some(q=>q.subject===subject)&&<p className="mt-3 text-sm text-muted-foreground">{t("No questions for this subject.","এই বিষয়ে প্রশ্ন নেই।")}</p>}</div>
      </>}
      {tab==="chapters" && <>
        <form onSubmit={addChapter} className={card+" grid gap-3"}>
          <h2 className="font-semibold text-primary">Chapter Management · {subjectName(subject,lang)}</h2>
          <div className="grid gap-3">
            <input name="title" required className={input} placeholder="Chapter title (English)"/>
            <input name="title_bn" className={input} placeholder="অধ্যায়ের নাম (বাংলা) — optional"/>
            <p className="text-xs text-muted-foreground">Chapter number স্বয়ংক্রিয়ভাবে পরের ক্রমে যুক্ত হবে।</p>
          </div>
          <button disabled={busy} className={btn}>{busy?"Saving…":"Add Chapter"}</button>
        </form>
        <div className={card+" grid gap-3"}>
          <h2 className="font-semibold text-primary">Bulk Chapter Import</h2>
          <p className="text-xs text-muted-foreground">প্রতি লাইনে শুধু English title, অথবা English title | বাংলা নাম। Chapter number নিজে থেকেই বসবে। পুরোনো Number | English | বাংলা format-ও চলবে।</p>
          <textarea value={chapterBulkText} onChange={e=>setChapterBulkText(e.target.value)} rows={6} className={input+" font-mono text-sm"} placeholder={"Chemistry and its Importance | রসায়ন ও এর গুরুত্ব\nStates of Matter | পদার্থের অবস্থা\nAtomic Structure"}/>
          <button type="button" disabled={busy} onClick={()=>void importChapters()} className={btnLight}>Import Chapters</button>
        </div>
        <div className={card}><h2 className="font-semibold text-primary">Existing Chapters</h2>
          {(data?.chapters.filter(ch=>ch.subject===subject) ?? []).map(ch=><div key={ch.id} className="flex items-center justify-between border-b py-3 text-sm"><div><b>Chapter {ch.chapter_no}: {ch.title_bn || ch.title}</b><div className="text-xs text-muted-foreground">{ch.title}</div></div><span className="text-xs text-muted-foreground">{data?.questions.filter(q=>q.chapter_id===ch.id).length ?? 0} MCQ</span></div>)}
          {!data?.chapters.some(ch=>ch.subject===subject)&&<p className="mt-3 text-sm text-muted-foreground">এখনো কোনো Chapter তৈরি হয়নি।</p>}
        </div>
      </>}
      {tab==="live" && <>
        <form onSubmit={e=>void createLiveExam(e)} className={card+" grid gap-3"}>
          <h2 className="font-semibold text-primary">Create Scheduled Live Exam</h2>
          <input value={examTitle} onChange={e=>setExamTitle(e.target.value)} className={input} placeholder="Exam title (e.g. Chemistry Chapter 1 Live Test)"/>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="grid gap-1 text-xs text-muted-foreground">Start time<input type="datetime-local" value={examStart} onChange={e=>setExamStart(e.target.value)} className={input}/></label>
            <label className="grid gap-1 text-xs text-muted-foreground">Registration / exam closes<input type="datetime-local" value={examEnd} onChange={e=>setExamEnd(e.target.value)} className={input}/></label>
            <label className="grid gap-1 text-xs text-muted-foreground">Duration (minutes)<input type="number" min="1" max="240" value={examDuration} onChange={e=>setExamDuration(e.target.value)} className={input}/></label>
            <label className="grid gap-1 text-xs text-muted-foreground">Question count<input type="number" min="1" max="500" value={examQuestionCount} onChange={e=>setExamQuestionCount(e.target.value)} className={input}/></label>
            <label className="grid gap-1 text-xs text-muted-foreground">Negative mark per wrong answer<input type="number" min="0" max="10" step="0.01" value={negativeMark} onChange={e=>setNegativeMark(e.target.value)} className={input}/></label>
          </div>
          <p className="text-xs text-muted-foreground">নির্বাচিত Chapter অথবা Mixed Exam হলে পুরো Subject-এর Question Bank থেকে Random প্রশ্ন নেওয়া হবে। Exam তৈরি হলে প্রশ্নগুলো স্থির থাকবে—পরবর্তীতে Question Bank বদলালেও এই পরীক্ষার প্রশ্ন বদলাবে না।</p>
          <button disabled={busy} className={btn}>{busy?"Creating…":"Create & Publish Live Exam"}</button>
        </form>
        <div className={card}><h2 className="font-semibold text-primary">Scheduled Exams</h2>
          {(data?.liveExams ?? []).filter(ex=>ex.subject===subject).map(ex=><div key={ex.id} className="border-b py-3 text-sm"><div className="font-semibold">{ex.title}</div><div className="text-xs text-muted-foreground">{new Date(ex.starts_at).toLocaleString()} · {ex.duration_minutes} min · {ex.status}</div></div>)}
          {!data?.liveExams.some(ex=>ex.subject===subject)&&<p className="mt-3 text-sm text-muted-foreground">এখনো Live Exam তৈরি হয়নি।</p>}
        </div>
      </>}
      {tab==="cq" && <form onSubmit={addCq} className={card+" grid gap-3"}><h2 className="font-semibold text-primary">{t("Add Creative Question","সৃজনশীল প্রশ্ন যোগ করো")}</h2><textarea name="stem" required rows={4} className={input} placeholder={t("Question stem / stimulus","উদ্দীপক লিখো")}/>{[1,2,3,4].map(n=><input key={n} name={"p"+n} className={input} placeholder={"("+String.fromCharCode(96+n)+") "+t("Question part","প্রশ্নের অংশ")}/>) }<button disabled={busy} className={btn}>{busy?t("Saving…","সংরক্ষণ হচ্ছে…"):t("Save CQ","CQ সংরক্ষণ")}</button></form>}
      {tab==="students" && <div className={card}><h2 className="font-semibold text-primary">{t("Registered Students","নিবন্ধিত শিক্ষার্থী")}</h2>{data?.profiles.map(p=><div key={p.id} className="border-b py-3 text-sm"><div className="font-semibold">{p.full_name||t("Name not provided","নাম নেই")}</div><div>{p.mobile}</div><div className="text-xs text-muted-foreground">{[p.school,p.student_group].filter(Boolean).join(" · ")||p.id}</div></div>)}{!data?.profiles.length&&<p className="mt-3 text-sm text-muted-foreground">{t("No student profiles found.","কোনো শিক্ষার্থী পাওয়া যায়নি।")}</p>}</div>}
      {tab==="submissions" && <div className={card}><h2 className="font-semibold text-primary">{t("Recent CQ Submissions","সাম্প্রতিক CQ জমা")}</h2>{data?.submissions.map(s=><div key={s.id} className="border-b py-4 text-sm"><b>{subjectName(s.subject,lang)}</b><div className="break-all text-xs text-muted-foreground">{s.user_id}</div><div className="text-xs text-muted-foreground">{new Date(s.created_at).toLocaleString()}</div><div className="mt-1">{s.file_paths.length} {t("file(s)","টি ফাইল")} · {s.status==="graded"?t("Graded","মূল্যায়িত"):t("Pending","অপেক্ষমাণ")}</div>{s.file_paths.map(path=><button key={path} className="mr-3 mt-2 text-accent underline" onClick={async()=>{const {data,error}=await supabase.storage.from("cq-answers").createSignedUrl(path,300);if(error)toast.error(error.message);else if(data?.signedUrl)window.open(data.signedUrl,"_blank","noopener,noreferrer");}}>{t("Open file","ফাইল খুলুন")}</button>)}<form className="mt-3 grid gap-2 sm:grid-cols-2" onSubmit={e=>{e.preventDefault();void gradeSubmission(s.id,e.currentTarget);}}><input name="marks" type="number" min="0" max="100" step="0.5" defaultValue={s.marks ?? ""} className={input} placeholder={t("Marks / 100","নম্বর / ১০০")}/><input name="feedback" defaultValue={s.feedback} className={input} placeholder={t("Teacher feedback","শিক্ষকের মন্তব্য")}/><button className={btn+" sm:col-span-2"}>{t("Save Evaluation","মূল্যায়ন সংরক্ষণ")}</button></form></div>)}{!data?.submissions.length&&<p className="mt-3 text-sm text-muted-foreground">{t("No CQ submissions yet.","এখনো কোনো CQ জমা নেই।")}</p>}</div>}
    </div>
    </div>
  </>;
}
