import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { CalendarClock, CheckCircle2, Clock3, Radio, ShieldCheck, XCircle } from "lucide-react";
import { toast } from "sonner";
import { RequireAuth, useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { card, btn, btnLight, input, meta } from "@/components/site-shell";
import { UDVASH_PROGRAM } from "@/lib/udvash-routine";

export const Route = createFileRoute("/admin-live-exams")({
  head: () => meta("Live Exam Manager", "Schedule routine-based live examinations."),
  component: () => <RequireAuth admin><AdminLiveExams /></RequireAuth>,
});

type RoutineEvent = {
  id: string; stage: number; sequence_no: number; girls_exam_date: string | null;
  boys_exam_date: string | null; subject: string; subject_bn: string;
  duration_minutes: number; total_marks: number | null; status: string;
  mcq_required: number; cq_total: number; short_total: number;
};
type LiveSchedule = {
  id: string; routine_event_id: string; batch: "girls" | "boys";
  title: string; starts_at: string; ends_at: string; status: string;
  duration_minutes: number; subject: string;
};
const todayInDhaka = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka" }).format(new Date());

function AdminLiveExams() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [eventId, setEventId] = useState("");
  const [batch, setBatch] = useState<"girls" | "boys">("boys");
  const [startTime, setStartTime] = useState("09:00");
  const [mcqMinutes, setMcqMinutes] = useState(30);
  const [writtenMinutes, setWrittenMinutes] = useState(60);
  const [graceMinutes, setGraceMinutes] = useState(7);
  const [busy, setBusy] = useState(false);

  const eventsQuery = useQuery({
    queryKey: ["admin-live-routine-events"],
    queryFn: async () => {
      const { data: program, error: programError } = await supabase
        .from("exam_programs").select("id,is_published").eq("slug", UDVASH_PROGRAM.slug).maybeSingle();
      if (programError) throw programError;
      if (!program) throw new Error("SSC Model Test 2027 Program পাওয়া যায়নি।");
      const { data, error } = await supabase.from("routine_events")
        .select("id,stage,sequence_no,girls_exam_date,boys_exam_date,subject,subject_bn,duration_minutes,total_marks,status,mcq_required,cq_total,short_total")
        .eq("program_id", program.id).order("stage").order("sequence_no");
      if (error) throw error;
      return { events: (data ?? []) as RoutineEvent[], programPublished: program.is_published };
    },
  });

  const schedulesQuery = useQuery({
    queryKey: ["admin-live-schedules"],
    queryFn: async () => {
      const { data, error } = await supabase.from("live_exams")
        .select("id,routine_event_id,batch,title,starts_at,ends_at,status,duration_minutes,subject")
        .not("routine_event_id", "is", null).order("starts_at", { ascending: false }).limit(200);
      if (error) throw error;
      return (data ?? []) as LiveSchedule[];
    },
  });

  const questionCountsQuery = useQuery({
    queryKey: ["admin-live-question-counts", eventId],
    enabled: !!eventId,
    queryFn: async () => {
      const [mcqs, cqs, shorts] = await Promise.all([
        supabase.from("routine_event_mcqs").select("id", { count: "exact", head: true }).eq("routine_event_id", eventId),
        supabase.from("routine_event_cqs").select("id", { count: "exact", head: true }).eq("routine_event_id", eventId),
        supabase.from("routine_event_short_questions").select("id", { count: "exact", head: true }).eq("routine_event_id", eventId),
      ]);
      const error = mcqs.error ?? cqs.error ?? shorts.error;
      if (error) throw error;
      return { mcq: mcqs.count ?? 0, cq: cqs.count ?? 0, short: shorts.count ?? 0 };
    },
  });

  const selectedEvent = useMemo(
    () => eventsQuery.data?.events.find(event => event.id === eventId) ?? null,
    [eventsQuery.data, eventId],
  );
  const scheduledDate = selectedEvent
    ? (batch === "girls" ? selectedEvent.girls_exam_date : selectedEvent.boys_exam_date)
    : null;

  const refresh = async () => {
    await Promise.all([
      qc.invalidateQueries({ queryKey: ["admin-live-schedules"] }),
      qc.invalidateQueries({ queryKey: ["routine-live-exams"] }),
    ]);
  };

  const saveSchedule = async (goLiveNow: boolean) => {
    if (!selectedEvent || !user?.id) return toast.error("প্রথমে Routine Test নির্বাচন করো।");
    if (!eventsQuery.data?.programPublished || selectedEvent.status !== "published") {
      return toast.error("আগে Program এবং Routine Test Publish করো।");
    }
    if (!scheduledDate) return toast.error("নির্বাচিত ব্যাচের Routine Date নেই।");
    if (mcqMinutes < 1 || writtenMinutes < 1 || mcqMinutes + writtenMinutes !== (selectedEvent.duration_minutes || 90) || graceMinutes < 0 || graceMinutes > 30) return toast.error("MCQ + Written সময় Routine-এর মোট সময়ের সমান হতে হবে; Grace ০–৩০ মিনিট রাখো।");
    const counts = questionCountsQuery.data;
    if (!counts) return toast.error("Question count যাচাই হচ্ছে; একটু পরে আবার চেষ্টা করো।");
    if (counts.mcq !== selectedEvent.mcq_required || counts.cq !== selectedEvent.cq_total || counts.short !== selectedEvent.short_total) {
      return toast.error(`প্রশ্নসংখ্যা মিলছে না। প্রয়োজন: MCQ ${selectedEvent.mcq_required}, CQ ${selectedEvent.cq_total}, Short ${selectedEvent.short_total}; যুক্ত আছে: MCQ ${counts.mcq}, CQ ${counts.cq}, Short ${counts.short}।`);
    }
    const today = todayInDhaka();
    if (goLiveNow && scheduledDate !== today) {
      return toast.error("এখনই Live করতে হলে নির্বাচিত ব্যাচের Routine Date আজ হতে হবে।");
    }
    const startsAt = goLiveNow ? new Date() : new Date(`${scheduledDate}T${startTime}:00+06:00`);
    if (!Number.isFinite(startsAt.getTime()) || (!goLiveNow && startsAt.getTime() <= Date.now())) {
      return toast.error("ভবিষ্যতের সঠিক সময় নির্বাচন করো; এখনই শুরু করতে 'এখনই Live' চাপো।");
    }
    const duration = Math.max(1, selectedEvent.duration_minutes || 90);
    const endsAt = new Date(`${scheduledDate}T23:59:59+06:00`);
    setBusy(true);
    try {
      const payload = {
        title: `${selectedEvent.subject_bn} · Step ${selectedEvent.stage} · Test ${selectedEvent.sequence_no} (${batch === "boys" ? "Boys" : "Girls"})`,
        subject: selectedEvent.subject,
        duration_minutes: duration,
        mcq_duration_minutes: mcqMinutes,
        written_duration_minutes: writtenMinutes,
        submission_grace_minutes: graceMinutes,
        starts_at: startsAt.toISOString(),
        ends_at: endsAt.toISOString(),
        negative_mark: 0,
        status: "published",
        show_result: false,
        created_by: user.id,
        routine_event_id: selectedEvent.id,
        batch,
      };
      const { data: existing, error: lookupError } = await supabase.from("live_exams")
        .select("id").eq("routine_event_id", selectedEvent.id).eq("batch", batch).maybeSingle();
      if (lookupError) throw lookupError;
      const result = existing
        ? await supabase.from("live_exams").update(payload).eq("id", existing.id).select("id").single()
        : await supabase.from("live_exams").insert(payload).select("id").single();
      if (result.error) throw result.error;
      toast.success(goLiveNow ? "পরীক্ষা এখন Live হয়েছে।" : "Routine অনুযায়ী Live Exam Schedule Publish হয়েছে।");
      await refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Live Exam Schedule করা যায়নি।");
    } finally {
      setBusy(false);
    }
  };

  const cancelSchedule = async (id: string) => {
    setBusy(true);
    const { error } = await supabase.from("live_exams").update({ status: "cancelled" }).eq("id", id);
    setBusy(false);
    if (error) return toast.error(error.message);
    toast.success("Live Exam বাতিল করা হয়েছে।");
    await refresh();
  };

  const dateLabel = (value: string) => new Date(value).toLocaleString("bn-BD", { timeZone: "Asia/Dhaka" });

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-7 sm:px-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div><p className="eyebrow">ADMIN · LIVE CONTROL</p><h1 className="font-display text-2xl font-extrabold text-foreground sm:text-3xl">Live Exam Manager</h1><p className="mt-1 text-sm text-muted-foreground">Routine অনুযায়ী প্রশ্নসহ MCQ + CQ + Short পরীক্ষা Live করো।</p></div>
        <Link to="/admin-routine" className={btnLight}>Routine & Questions</Link>
      </header>

      <section className={card + " space-y-4 rounded-2xl border border-border/70 p-4 sm:p-6"}>
        <div className="flex items-center gap-2"><Radio className="h-5 w-5 text-primary"/><h2 className="font-display text-lg font-extrabold">নতুন Live Exam Schedule</h2></div>
        {eventsQuery.isLoading ? <p role="status">Routine লোড হচ্ছে…</p> : eventsQuery.error ? <p role="alert" className="text-sm text-destructive">{eventsQuery.error.message}</p> : <>
          <label className="block text-sm font-bold">Routine Test নির্বাচন করো
            <select className={input + " mt-2"} value={eventId} onChange={event => setEventId(event.target.value)}>
              <option value="">বিষয় / Test নির্বাচন করো</option>
              {(eventsQuery.data?.events ?? []).map(event => <option key={event.id} value={event.id}>Step {event.stage} · Test {event.sequence_no} · {event.subject_bn} ({event.status === "published" ? "Published" : "Draft"})</option>)}
            </select>
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-sm font-bold">Batch
              <select className={input + " mt-2"} value={batch} onChange={event => setBatch(event.target.value as "girls" | "boys")}>
                <option value="boys">Boys' Batch</option><option value="girls">Girls' Batch</option>
              </select>
            </label>
            <label className="block text-sm font-bold">পরীক্ষা শুরুর সময় (Bangladesh)
              <input type="time" className={input + " mt-2"} value={startTime} onChange={event => setStartTime(event.target.value)}/>
            </label>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <label className="block text-sm font-bold">MCQ সময় (মিনিট)
              <input type="number" min={1} max={180} className={input + " mt-2"} value={mcqMinutes} onChange={event => setMcqMinutes(Number(event.target.value))}/>
            </label>
            <label className="block text-sm font-bold">Written সময় (মিনিট)
              <input type="number" min={1} max={240} className={input + " mt-2"} value={writtenMinutes} onChange={event => setWrittenMinutes(Number(event.target.value))}/>
            </label>
            <label className="block text-sm font-bold">Upload Grace (মিনিট)
              <input type="number" min={0} max={30} className={input + " mt-2"} value={graceMinutes} onChange={event => setGraceMinutes(Number(event.target.value))}/>
            </label>
          </div>
          {selectedEvent && <div className="rounded-xl border border-border bg-muted/40 p-3 text-sm">
            <p><strong>Routine Date:</strong> {scheduledDate || "তারিখ নির্ধারিত নেই"}</p>
            <p><strong>মোট পরীক্ষা:</strong> {mcqMinutes + writtenMinutes} মিনিট · MCQ {mcqMinutes} + Written {writtenMinutes} · Upload Grace {graceMinutes} মিনিট · <strong>পূর্ণমান:</strong> {selectedEvent.total_marks ?? "—"}</p>
            <p><strong>Question status:</strong> {questionCountsQuery.isLoading ? "যাচাই হচ্ছে…" : questionCountsQuery.data ? `MCQ ${questionCountsQuery.data.mcq}/${selectedEvent.mcq_required} · CQ ${questionCountsQuery.data.cq}/${selectedEvent.cq_total} · Short ${questionCountsQuery.data.short}/${selectedEvent.short_total}` : "Question count পাওয়া যায়নি"}</p>
          </div>}
          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={busy || !selectedEvent || !scheduledDate} onClick={() => void saveSchedule(false)} className={btn}><CalendarClock className="h-4 w-4"/> Schedule & Publish</button>
            <button type="button" disabled={busy || !selectedEvent || scheduledDate !== todayInDhaka()} onClick={() => void saveSchedule(true)} className={btnLight}><Radio className="h-4 w-4"/> আজ এখনই Live করো</button>
          </div>
          <p className="text-xs leading-5 text-muted-foreground">Schedule Publish করলে নির্ধারিত তারিখ ও সময়ে শিক্ষার্থীরা Live Exam পেজে পরীক্ষা দেখতে পাবে। “এখনই Live” শুধু আজকের Routine Date-এ চালু হবে এবং Routine-এর নির্ধারিত সময় অনুযায়ী স্বয়ংক্রিয়ভাবে শেষ হবে।</p>
        </>}
      </section>

      <section className={card + " rounded-2xl border border-border/70 p-4 sm:p-6"}>
        <h2 className="mb-4 font-display text-lg font-extrabold">প্রকাশিত / Scheduled Live Exams</h2>
        {schedulesQuery.isLoading ? <p role="status">Schedule লোড হচ্ছে…</p> : schedulesQuery.error ? <p role="alert" className="text-sm text-destructive">{schedulesQuery.error.message}</p> : schedulesQuery.data?.length ? <div className="grid gap-3">
          {schedulesQuery.data.map(schedule => <article key={schedule.id} className="rounded-xl border border-border p-3 sm:p-4">
            <div className="flex flex-wrap items-center justify-between gap-2"><div><h3 className="font-bold">{schedule.title}</h3><p className="mt-1 text-xs text-muted-foreground">{schedule.batch === "boys" ? "Boys' Batch" : "Girls' Batch"} · {schedule.duration_minutes} মিনিট</p></div><span className="rounded-full bg-secondary px-3 py-1 text-xs font-bold">{schedule.status}</span></div>
            <p className="mt-2 flex items-center gap-2 text-xs text-muted-foreground"><Clock3 className="h-3.5 w-3.5"/> {dateLabel(schedule.starts_at)} – {dateLabel(schedule.ends_at)}</p>
            {schedule.status === "published" && <button type="button" disabled={busy} onClick={() => void cancelSchedule(schedule.id)} className="mt-3 inline-flex items-center gap-2 rounded-lg border border-destructive/30 px-3 py-2 text-xs font-bold text-destructive"><XCircle className="h-4 w-4"/> Cancel Schedule</button>}
          </article>)}
        </div> : <p className="text-sm text-muted-foreground">এখনো কোনো Live Exam Schedule করা হয়নি।</p>}
      </section>
      <div className="flex items-start gap-2 rounded-xl border border-primary/20 bg-primary/5 p-3 text-xs leading-5 text-muted-foreground"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary"/> Students only see published schedules. The database also checks the published schedule before allowing a new attempt. Existing Routine Question Bank and question links are not copied or deleted.</div>
      <Link to="/admin" className="inline-flex items-center gap-2 text-sm font-bold text-primary"><CheckCircle2 className="h-4 w-4"/> Admin Dashboard</Link>
    </main>
  );
}
