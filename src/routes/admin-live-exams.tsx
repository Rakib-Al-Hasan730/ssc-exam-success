import { MathText } from "@/components/math-text";
/* eslint-disable @typescript-eslint/no-explicit-any */
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { AnswerSheetAnnotator, type AnswerStroke } from "@/components/answer-sheet-annotator";
import { getRoutineExamFileLabel } from "@/lib/routine-exam-files";
import type { SupabaseClient } from "@supabase/supabase-js";
import { CalendarClock, CheckCircle2, Clock3, FileUp, Radio, ShieldCheck, Sparkles, XCircle } from "lucide-react";
import { toast } from "sonner";
import { RequireAuth, useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { card, btn, btnLight, input, meta } from "@/components/site-shell";
import { UDVASH_PROGRAM } from "@/lib/udvash-routine";
import { AdminExamNotificationSettings } from "@/components/exam-alert-hub";

const db = supabase as unknown as SupabaseClient;

export const Route = createFileRoute("/admin-live-exams")({
  head: () => meta("Live Exam Manager", "Schedule routine-based live examinations."),
  component: () => <RequireAuth admin><AdminLiveExams mode="manager" /></RequireAuth>,
});

type RoutineEvent = {
  id: string; stage: number; sequence_no: number; girls_exam_date: string | null;
  boys_exam_date: string | null; subject: string; subject_bn: string;
  duration_minutes: number; total_marks: number | null; status: string;
  mcq_required: number; cq_total: number; short_total: number; set_no?: number; set_label?: string;
};
type LiveSchedule = {
  id: string; routine_event_id: string; batch: "girls" | "boys";
  title: string; starts_at: string; ends_at: string; status: string;
  duration_minutes: number; subject: string;
  mcq_duration_minutes: number; written_duration_minutes: number; submission_grace_minutes: number;
};
const todayInDhaka = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka" }).format(new Date());

export function AdminLiveExams({ mode = "manager" }: { mode?: "manager" | "grading" }) {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [eventId, setEventId] = useState("");
  const [batch, setBatch] = useState<"girls" | "boys">("boys");
  const [startTime, setStartTime] = useState("09:00");
  const [startDate, setStartDate] = useState(todayInDhaka());
  const [deadlineDate, setDeadlineDate] = useState(todayInDhaka());
  const [deadlineTime, setDeadlineTime] = useState("22:00");
  const [mcqMinutes, setMcqMinutes] = useState(30);
  const [writtenMinutes, setWrittenMinutes] = useState(60);
  const [graceMinutes, setGraceMinutes] = useState(10);
  const [busy, setBusy] = useState(false);
  const [gradeDrafts, setGradeDrafts] = useState<Record<string, { marks: Record<string,string>; feedback: string }>>({});
  const [topicGuideDrafts, setTopicGuideDrafts] = useState<Record<string, { questionText: string; modelAnswer: string; maxMarks: string }>>({});
  const [editingFileId, setEditingFileId] = useState<string | null>(null);
  const [savingReviewFileId, setSavingReviewFileId] = useState<string | null>(null);
  const [selectedReviewId, setSelectedReviewId] = useState<string | null>(null);
  const [aiBusyQuestionId, setAiBusyQuestionId] = useState<string | null>(null);
  const [reviewSearch, setReviewSearch] = useState("");
  const [reviewStatus, setReviewStatus] = useState<"all" | "pending" | "graded">("all");

  const eventsQuery = useQuery({
    queryKey: ["admin-live-routine-events"],
    enabled: mode === "manager",
    queryFn: async () => {
      const { data: program, error: programError } = await (db as any)
        .from("exam_programs").select("id,is_published").eq("slug", UDVASH_PROGRAM.slug).maybeSingle();
      if (programError) throw programError;
      if (!program) throw new Error("SSC Model Test 2027 Program পাওয়া যায়নি।");
      const { data, error } = await db.from("routine_events")
        .select("id,stage,sequence_no,girls_exam_date,boys_exam_date,subject,subject_bn,duration_minutes,total_marks,status,mcq_required,cq_total,short_total,set_no,set_label")
        .eq("program_id", program.id).order("stage").order("sequence_no");
      if (error) throw error;
      return { events: (data ?? []) as RoutineEvent[], programPublished: program.is_published };
    },
  });

  const schedulesQuery = useQuery({
    queryKey: ["admin-live-schedules"],
    enabled: mode === "manager",
    queryFn: async () => {
      const { data, error } = await db.from("live_exams")
        .select("id,routine_event_id,batch,title,starts_at,ends_at,status,duration_minutes,subject,mcq_duration_minutes,written_duration_minutes,submission_grace_minutes")
        .not("routine_event_id", "is", null).order("starts_at", { ascending: false }).limit(200);
      if (error) throw error;
      return (data ?? []) as LiveSchedule[];
    },
  });

  const questionCountsQuery = useQuery({
    queryKey: ["admin-live-question-counts", eventId],
    enabled: mode === "manager" && !!eventId,
    queryFn: async () => {
      const [mcqs, cqs, shorts] = await Promise.all([
        db.from("routine_event_mcqs").select("id", { count: "exact", head: true }).eq("routine_event_id", eventId),
        db.from("routine_event_cqs").select("id", { count: "exact", head: true }).eq("routine_event_id", eventId),
        db.from("routine_event_short_questions").select("id", { count: "exact", head: true }).eq("routine_event_id", eventId),
      ]);
      const error = mcqs.error ?? cqs.error ?? shorts.error;
      if (error) throw error;
      return { mcq: mcqs.count ?? 0, cq: cqs.count ?? 0, short: shorts.count ?? 0 };
    },
  });

  const submissionsQuery = useQuery({
    queryKey: ["admin-routine-live-submissions"],
    enabled: mode === "grading",
    staleTime: 10_000,
    queryFn: async () => {
      const { data: attempts, error: attemptError } = await db.from("routine_exam_attempts")
        .select("id,routine_event_id,user_id,status,started_at,submitted_at,mcq_answers,selected_cq_ids,selected_short_ids,mcq_score,written_score,total_score,feedback,written_question_marks,religion_track")
        .in("status", ["submitted", "graded"]).order("submitted_at", { ascending: false }).limit(500);
      if (attemptError) throw attemptError;
      const rows: any[] = attempts ?? [];
      if (!rows.length) return [];
      const eventIds = [...new Set(rows.map(row => row.routine_event_id))];
      const cqIds = [...new Set(rows.flatMap(row => row.selected_cq_ids ?? []))];
      const shortIds = [...new Set(rows.flatMap(row => row.selected_short_ids ?? []))];
      const mcqIds = [...new Set(rows.flatMap(row => Object.keys(row.mcq_answers ?? {})))];
      const userIds = [...new Set(rows.map(row => row.user_id))];
      const [eventRows, fileRows, cqRows, cqAnswerRows, shortRows, eventMcqRows, profileRows, cqOrderRows, shortOrderRows, shortAnswerRows, topicRows] = await Promise.all([
        db.from("routine_events").select("id,subject_bn,stage,sequence_no,total_marks,mcq_required,cq_attempt,short_attempt,mcq_marks,cq_marks,short_marks,short_attempt").in("id", eventIds),
        db.from("routine_exam_written_files").select("id,attempt_id,section,question_id,topic_id,bucket_id,object_path,file_name,content_type,review_object_path,review_file_name,review_content_type,reviewed_at,review_annotations").in("attempt_id", rows.map(row => row.id)),
        cqIds.length ? db.from("cq_questions").select("id,stem,parts,part_labels").in("id", cqIds) : Promise.resolve({ data: [], error: null }),
        cqIds.length ? db.from("cq_question_answers").select("question_id,answer").in("question_id", cqIds) : Promise.resolve({ data: [], error: null }),
        shortIds.length ? db.from("short_questions").select("id,question,marks").in("id", shortIds) : Promise.resolve({ data: [], error: null }),
        db.from("routine_event_mcqs").select("routine_event_id,question_id,position").in("routine_event_id", eventIds),
        userIds.length ? db.from("profiles").select("id,full_name").in("id", userIds) : Promise.resolve({ data: [], error: null }),
        db.from("routine_event_cqs").select("routine_event_id,cq_question_id,position").in("routine_event_id", eventIds),
        db.from("routine_event_short_questions").select("routine_event_id,short_question_id,position").in("routine_event_id", eventIds),
        shortIds.length ? db.from("short_question_answers").select("question_id,answer").in("question_id", shortIds) : Promise.resolve({ data: [], error: null }),
        db.from("routine_event_topics").select("id,title,routine_event_id,question_text,model_answer,max_marks").in("routine_event_id", eventIds),
      ]);
      const allMcqIds = [...new Set([...mcqIds, ...(eventMcqRows.data ?? []).map((item: any) => item.question_id)])];
      const [mcqQuestionRows, answerRows] = await Promise.all([
        allMcqIds.length ? db.from("mcq_questions").select("id,question,options,option_labels,explanation").in("id", allMcqIds) : Promise.resolve({ data: [], error: null }),
        allMcqIds.length ? db.from("mcq_answers").select("question_id,correct").in("question_id", allMcqIds) : Promise.resolve({ data: [], error: null }),
      ]);
      const failure = eventRows.error ?? fileRows.error ?? cqRows.error ?? cqAnswerRows.error ?? shortRows.error ?? eventMcqRows.error ?? mcqQuestionRows.error ?? answerRows.error ?? profileRows.error ?? cqOrderRows.error ?? shortOrderRows.error ?? shortAnswerRows.error ?? topicRows.error;
      if (failure) throw failure;
      const eventMap = new Map<string, any>((eventRows.data ?? []).map((row: any) => [row.id, row]));
      const cqAnswerMap = new Map<string, string>((cqAnswerRows.data ?? []).map((row: any) => [row.question_id, row.answer]));
      const cqMap = new Map<string, any>((cqRows.data ?? []).map((row: any) => [row.id, { ...row, solution: cqAnswerMap.get(row.id) ?? "" }]));
      const shortAnswerMap = new Map<string, string>((shortAnswerRows.data ?? []).map((row: any) => [row.question_id, row.answer]));
      const shortMap = new Map<string, any>((shortRows.data ?? []).map((row: any) => [row.id, { ...row, answer: shortAnswerMap.get(row.id) ?? "" }]));
      const keyMap = new Map<string, number>((answerRows.data ?? []).map((row: any) => [row.question_id, row.correct]));
      const mcqQuestionMap = new Map<string, any>((mcqQuestionRows.data ?? []).map((row: any) => [row.id, row]));
      const mcqOrderMap = new Map<string, any[]>();
      for (const item of eventMcqRows.data ?? []) {
        const list = mcqOrderMap.get(item.routine_event_id) ?? [];
        list.push(item);
        mcqOrderMap.set(item.routine_event_id, list);
      }
      const profileMap = new Map<string, string>((profileRows.data ?? []).map((row: any) => [row.id, row.full_name]));
      const cqPositionMap = new Map<string, number>((cqOrderRows.data ?? []).map((row: any) => [row.routine_event_id + ":" + row.cq_question_id, row.position]));
      const shortPositionMap = new Map<string, number>((shortOrderRows.data ?? []).map((row: any) => [row.routine_event_id + ":" + row.short_question_id, row.position]));
      const fileRowsList = fileRows.data ?? [];
      const topicTitleMap = new Map<string, string>((topicRows.data ?? []).map((topic: any) => [topic.id, topic.title]));
      const signedPaths = fileRowsList.flatMap((file: any) => [file.object_path, ...(file.review_object_path ? [file.review_object_path] : [])]);
      const signedFilesMap = new Map<string, string>();
      if (signedPaths.length) {
        const { data: signedRows, error: signedError } = await supabase.storage.from("routine-exam-answers").createSignedUrls(signedPaths, 3600);
        if (signedError) throw signedError;
        for (const item of signedRows ?? []) if (item.path && item.signedUrl) signedFilesMap.set(item.path, item.signedUrl);
      }
      const signedFiles = fileRowsList.map((file: any) => ({ ...file, topicTitle: file.topic_id ? topicTitleMap.get(file.topic_id) ?? "Topic" : null, url: signedFilesMap.get(file.object_path) ?? "", reviewUrl: file.review_object_path ? signedFilesMap.get(file.review_object_path) ?? null : null })).filter((file: any) => file.url);
      return rows.map((row: any) => {
        const correct = Object.entries(row.mcq_answers ?? {}).filter(([id, value]) => keyMap.get(id) === Number(value)).length;
        const answered = Object.keys(row.mcq_answers ?? {}).length;
        const event = eventMap.get(row.routine_event_id);
        const mcqScore = event && event.mcq_marks > 0 && event.mcq_required > 0
          ? Math.round((correct * event.mcq_marks / event.mcq_required) * 100) / 100 : 0;
        return {
          ...row, event, correct, answered, mcqScore, studentName: profileMap.get(row.user_id) ?? "",
          mcqs: (mcqOrderMap.get(row.routine_event_id) ?? []).filter((item: any) => !item.religion_track || item.religion_track === row.religion_track).slice().sort((a: any, b: any) => a.position - b.position).map((item: any) => {
            const question = mcqQuestionMap.get(item.question_id);
            const pickedRaw = row.mcq_answers?.[item.question_id];
            return question ? { ...question, position: item.position, picked: pickedRaw === undefined ? null : Number(pickedRaw), correct: keyMap.get(item.question_id) ?? null } : null;
          }).filter(Boolean),
          cqs: (row.selected_cq_ids ?? []).map((id: string) => ({ question: cqMap.get(id), position: cqPositionMap.get(row.routine_event_id + ":" + id) ?? Number.MAX_SAFE_INTEGER })).filter((x: any) => x.question).sort((x: any, y: any) => x.position - y.position).map((x: any) => x.question),
          shorts: (row.selected_short_ids ?? []).map((id: string) => ({ question: shortMap.get(id), position: shortPositionMap.get(row.routine_event_id + ":" + id) ?? Number.MAX_SAFE_INTEGER })).filter((x: any) => x.question).sort((x: any, y: any) => x.position - y.position).map((x: any) => x.question),
          topics: (topicRows.data ?? []).filter((topic: any) => topic.routine_event_id === row.routine_event_id),
          files: signedFiles.filter((file: any) => file.attempt_id === row.id),
        };
      });
    },
  });

  const filteredSubmissions = useMemo(() => (submissionsQuery.data ?? []).filter((row: any) => {
    const query = reviewSearch.trim().toLocaleLowerCase();
    const matchesSearch = !query || [row.studentName, row.event?.subject_bn, row.event?.subject, row.user_id].some(value => String(value ?? "").toLocaleLowerCase().includes(query));
    const matchesStatus = reviewStatus === "all" || (reviewStatus === "graded" ? row.status === "graded" : row.status !== "graded");
    return matchesSearch && matchesStatus;
  }), [submissionsQuery.data, reviewSearch, reviewStatus]);

  const finalizeExpiredAttempts = async () => {
    setBusy(true);
    try {
      const { data, error } = await db.rpc("finalize_expired_routine_exam_attempts");
      if (error) throw error;
      toast.success(Number(data ?? 0) + "টি মেয়াদোত্তীর্ণ পরীক্ষা Submit করা হয়েছে।");
      await qc.invalidateQueries({ queryKey: ["admin-routine-live-submissions"] });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Expired attempt finalization failed.");
    } finally {
      setBusy(false);
    }
  };

  const uploadReviewCopy = async (row: any, fileRow: any, file: File) => {
    const allowed = ["image/jpeg", "image/png", "image/webp", "application/pdf"];
    if (!allowed.includes(file.type) || file.size > 10 * 1024 * 1024) return void toast.error("JPG, PNG, WEBP বা PDF; সর্বোচ্চ ১০ MB।");
    setBusy(true);
    setSavingReviewFileId(fileRow.id);
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    const path = row.user_id + "/" + row.id + "/review-" + crypto.randomUUID() + "-" + safeName;
    try {
      const { error: uploadError } = await supabase.storage.from("routine-exam-answers").upload(path, file, { contentType: file.type, upsert: false });
      if (uploadError) throw uploadError;
      const { error } = await db.from("routine_exam_written_files").update({
        review_object_path: path, review_file_name: file.name,
        review_content_type: file.type, reviewed_at: new Date().toISOString(),
      }).eq("id", fileRow.id);
      if (error) {
        await supabase.storage.from("routine-exam-answers").remove([path]);
        throw error;
      }
      if (fileRow.review_object_path) {
        const cleanup = await supabase.storage.from("routine-exam-answers").remove([fileRow.review_object_path]);
        if (cleanup.error) toast.warning("নতুন চিহ্নিত খাতা Save হয়েছে; আগের review copy Storage থেকে মুছতে পারেনি।");
      }
      toast.success("শিক্ষকের চিহ্নিত খাতা শিক্ষার্থীর জন্য সংরক্ষিত হয়েছে।");
      await qc.invalidateQueries({ queryKey: ["admin-routine-live-submissions"] });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "চিহ্নিত খাতা Upload হয়নি।");
    } finally {
      setBusy(false);
      setSavingReviewFileId(null);
    }
  };

  const saveReviewAnnotations = async (attemptId: string, fileId: string, strokes: AnswerStroke[]) => {
    const { data, error } = await db.from("routine_exam_written_files")
      .update({ review_annotations: strokes })
      .eq("id", fileId)
      .eq("attempt_id", attemptId)
      .select("id")
      .maybeSingle();
    if (error) { toast.error("Marking Draft auto-save হয়নি: " + error.message); throw error; }
    if (!data) throw new Error("এই খাতার Marking Draft সংরক্ষণ করা যায়নি; ফাইলের রেকর্ড পাওয়া যায়নি।");
  };

  const evaluateWrittenQuestion = async (
    row: any, questionId: string, section: "cq" | "short" | "topic", maxMarks: number,
    questionText: string, modelAnswer: string, answerFiles: any[],
  ) => {
    if (!answerFiles.length) return void toast.error("এই প্রশ্নের শিক্ষার্থীর খাতা পাওয়া যায়নি।");
    if (!modelAnswer.trim()) return void toast.error("আগে এই প্রশ্নের আদর্শ উত্তর যুক্ত করো; AI মূল্যায়নে সেটি প্রয়োজন।");
    if (answerFiles.length > 8) return void toast.error("একবারে সর্বোচ্চ ৮টি ফাইল মূল্যায়ন করা যাবে। এই Topic-এর উত্তর ৮টির বেশি হলে পৃষ্ঠা একত্র করে PDF বানিয়ে আপলোড করো।");
    setAiBusyQuestionId(questionId);
    try {
      const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
      if (sessionError || !sessionData.session?.access_token) throw new Error("লগইন সেশন পাওয়া যায়নি। আবার লগইন করো।");
      const files = await Promise.all(answerFiles.map(async (file: any) => {
        const response = await fetch(file.url);
        if (!response.ok) throw new Error("খাতার ফাইল ডাউনলোড করা যায়নি: " + file.file_name);
        let uploadBlob = await response.blob();
        let mimeType = file.content_type || uploadBlob.type;
        if (mimeType.startsWith("image/")) {
          const bitmap = await createImageBitmap(uploadBlob);
          const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
          const canvas = document.createElement("canvas");
          canvas.width = Math.max(1, Math.round(bitmap.width * scale));
          canvas.height = Math.max(1, Math.round(bitmap.height * scale));
          const context = canvas.getContext("2d");
          if (!context) throw new Error("ছবি প্রস্তুত করা যায়নি।");
          context.fillStyle = "#ffffff";
          context.fillRect(0, 0, canvas.width, canvas.height);
          context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
          bitmap.close();
          uploadBlob = await new Promise<Blob>((resolve, reject) =>
            canvas.toBlob((value) => value ? resolve(value) : reject(new Error("ছবি Compress করা যায়নি।")), "image/jpeg", 0.76)
          );
          mimeType = "image/jpeg";
        } else if (uploadBlob.size > 2.5 * 1024 * 1024) {
          throw new Error("PDF ফাইল ২.৫ MB-এর বেশি; ছোট PDF বা পৃষ্ঠা-ভাগ করা ফাইল ব্যবহার করো।");
        }
        const data = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result).split(",")[1] ?? "");
          reader.onerror = () => reject(new Error("ফাইল পড়া যায়নি।"));
          reader.readAsDataURL(uploadBlob);
        });
        return { mimeType, data };
      }));
      const response = await fetch("/api/ai-evaluate", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + sessionData.session.access_token },
        body: JSON.stringify({ section, questionText, modelAnswer, maxMarks, subject: row.event?.subject_bn || row.event?.subject || "SSC", questionType: section === "topic" ? "Written composition / grammar / constructed response" : section, files }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Gemini মূল্যায়ন ব্যর্থ হয়েছে।");
      const note = [
        "Gemini প্রস্তাব (শিক্ষক যাচাই বাকি): " + result.suggestedMarks + "/" + maxMarks,
        "Confidence: " + result.confidence,
        ...(result.strengths?.length ? ["ভালো দিক: " + result.strengths.join("; ")] : []),
        ...(result.improvements?.length ? ["উন্নতি: " + result.improvements.join("; ")] : []),\n        ...(result.rubricBreakdown?.length ? ["মানদণ্ডভিত্তিক নম্বর: " + result.rubricBreakdown.map((item: any) => item.criterion + " " + item.marks + "/" + item.maxMarks + (item.comment ? " (" + item.comment + ")" : "")).join("; ")] : []),
        result.examinerNote || "",
        result.unreadable ? "সতর্কতা: খাতার কিছু অংশ অস্পষ্ট/অপাঠ্য।" : "",
      ].filter(Boolean).join("\n");
      setGradeDrafts((previous) => {
        const current = previous[row.id] ?? {
          marks: Object.fromEntries(Object.entries(row.written_question_marks ?? {}).map(([id, value]: [string, any]) => [id, String(value.marks ?? "")])),
          feedback: row.feedback ?? "",
        };
        return { ...previous, [row.id]: {
          ...current,
          marks: { ...current.marks, [questionId]: String(result.suggestedMarks) },
          feedback: current.feedback?.trim() ? current.feedback + "\n\n" + note : note,
        } };
      });
      toast.success("Gemini " + result.suggestedMarks + "/" + maxMarks + " নম্বর প্রস্তাব করেছে। যাচাই করে Draft Save বা Publish করো।");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gemini মূল্যায়ন করা যায়নি।");
    } finally {
      setAiBusyQuestionId(null);
    }
  };

  const topicGuideFor = (topic: any) => topicGuideDrafts[topic.id] ?? {
    questionText: topic.question_text ?? "", modelAnswer: topic.model_answer ?? "", maxMarks: topic.max_marks == null ? "" : String(topic.max_marks),
  };

  const saveTopicGuide = async (topic: any) => {
    const guide = topicGuideFor(topic);
    const max = Number(guide.maxMarks);
    if (!guide.questionText.trim()) return void toast.error("এই Topic-এর প্রশ্ন/নির্দেশনা লিখো।");
    if (!guide.modelAnswer.trim()) return void toast.error("এই Topic-এর আদর্শ উত্তর লিখো।");
    if (!Number.isFinite(max) || max <= 0 || max > 100) return void toast.error("পূর্ণমান ০-এর বেশি এবং ১০০-এর মধ্যে দাও।");
    setBusy(true);
    const { error } = await db.from("routine_event_topics").update({ question_text: guide.questionText.trim(), model_answer: guide.modelAnswer.trim(), max_marks: max }).eq("id", topic.id);
    setBusy(false);
    if (error) return void toast.error("Topic marking guide Save হয়নি: " + error.message);
    toast.success(topic.title + " marking guide Save হয়েছে।");
    await qc.invalidateQueries({ queryKey: ["admin-routine-live-submissions"] });
  };

  const gradeDraftFor = (row: any) => gradeDrafts[row.id] ?? {
    marks: Object.fromEntries(Object.entries(row.written_question_marks ?? {}).map(([id, value]: [string, any]) => [id, String(value.marks ?? "")])),
    feedback: row.feedback ?? "",
  };

  const saveWrittenGradeDraft = async (row: NonNullable<typeof submissionsQuery.data>[number]) => {
    const draft = gradeDraftFor(row);
    const questionMarks: Record<string, { marks: number; max: number; section: "cq" | "short" | "topic" }> = {};
    const maxCqEach = Number(row.event?.cq_marks ?? 0) > 0 ? Number(row.event.cq_marks) / Math.max(1, Number(row.event?.cq_attempt ?? row.cqs.length)) : 10;
    const maxShortEach = (question: any) => Number(question.marks ?? 0) > 0 ? Number(question.marks) : (Number(row.event?.short_marks ?? 0) > 0 ? Number(row.event.short_marks) / Math.max(1, Number(row.event?.short_attempt ?? row.shorts.length)) : 2);
    for (const question of row.cqs) {
      const raw = draft.marks[question.id] ?? "";
      if (!raw.trim()) continue;
      const marks = Number(raw);
      if (!Number.isFinite(marks) || marks < 0 || marks > maxCqEach) return void toast.error("CQ-এর নম্বর ০ থেকে " + maxCqEach + "-এর মধ্যে দাও।");
      questionMarks[question.id] = { marks, max: maxCqEach, section: "cq" };
    }
    for (const question of row.shorts) {
      const raw = draft.marks[question.id] ?? "";
      if (!raw.trim()) continue;
      const max = maxShortEach(question);
      const marks = Number(raw);
      if (!Number.isFinite(marks) || marks < 0 || marks > max) return void toast.error("Short Question-এর নম্বর ০ থেকে " + max + "-এর মধ্যে দাও।");
      questionMarks[question.id] = { marks, max, section: "short" };
    }
    for (const topic of row.topics ?? []) {
      const raw = draft.marks[topic.id] ?? "";
      if (!raw.trim()) continue;
      const max = Number(topic.max_marks);
      const marks = Number(raw);
      if (!Number.isFinite(max) || max <= 0 || !Number.isFinite(marks) || marks < 0 || marks > max) return void toast.error(topic.title + " নম্বর ০ থেকে " + max + "-এর মধ্যে দাও; আগে পূর্ণমান Save করো।");
      questionMarks[topic.id] = { marks, max, section: "topic" };
    }
    setBusy(true);
    const { error } = await db.from("routine_exam_attempts").update({
      status: "submitted", written_score: null, total_score: null, graded_at: null,
      written_question_marks: questionMarks, feedback: draft.feedback,
    }).eq("id", row.id);
    setBusy(false);
    if (error) return void toast.error(error.message);
    toast.success("নম্বর ও Feedback Draft হিসেবে Save হয়েছে; এখনো শিক্ষার্থীর কাছে প্রকাশ হয়নি।");
    await qc.invalidateQueries({ queryKey: ["admin-routine-live-submissions"] });
  };

  const saveWrittenGrade = async (row: NonNullable<typeof submissionsQuery.data>[number]) => {
    const draft = gradeDraftFor(row);
    const questionMarks: Record<string, { marks: number; max: number; section: "cq" | "short" | "topic" }> = {};
    const maxCqEach = Number(row.event?.cq_marks ?? 0) > 0 ? Number(row.event.cq_marks) / Math.max(1, Number(row.event?.cq_attempt ?? row.cqs.length)) : 10;
    const maxShortEach = (question: any) => Number(question.marks ?? 0) > 0 ? Number(question.marks) : (Number(row.event?.short_marks ?? 0) > 0 ? Number(row.event.short_marks) / Math.max(1, Number(row.event?.short_attempt ?? row.shorts.length)) : 2);
    let cqTotal = 0;
    let shortTotal = 0;
    let topicTotal = 0;
    for (const question of row.cqs) {
      const raw = draft.marks[question.id] ?? "";
      const marks = Number(raw);
      if (!raw.trim() || !Number.isFinite(marks) || marks < 0 || marks > maxCqEach) return void toast.error("প্রতিটি CQ-এর নম্বর ০ থেকে " + maxCqEach + "-এর মধ্যে দাও।");
      questionMarks[question.id] = { marks, max: maxCqEach, section: "cq" };
      cqTotal += marks;
    }
    for (const question of row.shorts) {
      const raw = draft.marks[question.id] ?? "";
      const max = maxShortEach(question);
      const marks = Number(raw);
      if (!raw.trim() || !Number.isFinite(marks) || marks < 0 || marks > max) return void toast.error("প্রতিটি Short Question-এর নম্বর ০ থেকে " + max + "-এর মধ্যে দাও।");
      questionMarks[question.id] = { marks, max, section: "short" };
      shortTotal += marks;
    }
    for (const topic of row.topics ?? []) {
      const answerFiles = row.files.filter((file: any) => file.section === "topic" && file.topic_id === topic.id);
      if (!answerFiles.length) continue;
      const raw = draft.marks[topic.id] ?? "";
      const max = Number(topic.max_marks);
      const marks = Number(raw);
      if (!raw.trim() || !Number.isFinite(max) || max <= 0 || !Number.isFinite(marks) || marks < 0 || marks > max) return void toast.error(topic.title + " উত্তরপত্রের নম্বর ০ থেকে " + max + "-এর মধ্যে দিতে হবে। আগে marking guide ও পূর্ণমান Save করো।");
      questionMarks[topic.id] = { marks, max, section: "topic" };
      topicTotal += marks;
    }
    const written = Math.round((cqTotal + shortTotal + topicTotal) * 100) / 100;
    const total = Math.round((row.mcqScore + written) * 100) / 100;
    setBusy(true);
    const { error } = await db.from("routine_exam_attempts").update({
      status: "graded", mcq_score: row.mcqScore, written_score: written,
      total_score: total, written_question_marks: questionMarks,
      feedback: draft.feedback, graded_at: new Date().toISOString(),
    }).eq("id", row.id);
    setBusy(false);
    if (error) return void toast.error(error.message);
    toast.success("প্রশ্নভিত্তিক নম্বর Save ও Publish হয়েছে।");
    await qc.invalidateQueries({ queryKey: ["admin-routine-live-submissions"] });
    await qc.invalidateQueries({ queryKey: ["routine-live-exams"] });
  };

  const selectedEvent = useMemo(
    () => eventsQuery.data?.events.find(event => event.id === eventId) ?? null,
    [eventsQuery.data, eventId],
  );
  const scheduledDate = selectedEvent
    ? (batch === "girls" ? selectedEvent.girls_exam_date : selectedEvent.boys_exam_date)
    : null;

  useEffect(() => {
    if (!selectedEvent) return;
    const current = schedulesQuery.data?.find(row => row.routine_event_id === selectedEvent.id && row.batch === batch);
    setMcqMinutes(current?.mcq_duration_minutes ?? 30);
    setWrittenMinutes(current?.written_duration_minutes ?? 60);
    setGraceMinutes(10);
    const parts = (value?: string) => value ? new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date(value)).replace(",", "").split(" ") : [];
    if (current?.starts_at) { const p = parts(current.starts_at); if (p[0]) setStartDate(p[0]); if (p[1]) setStartTime(p[1]); } else setStartDate(todayInDhaka());
    const today = todayInDhaka();
    if (current?.ends_at) {
      const p = parts(current.ends_at);
      const end = new Date(current.ends_at);
      if (end.getTime() > Date.now()) { if (p[0]) setDeadlineDate(p[0]); if (p[1]) setDeadlineTime(p[1]); }
      else { setDeadlineDate(today); setDeadlineTime("23:59"); }
    } else {
      setDeadlineDate(scheduledDate && scheduledDate >= today ? scheduledDate : today);
      setDeadlineTime("23:59");
    }
  }, [selectedEvent, batch, schedulesQuery.data]);

  const refresh = async () => {
    await Promise.all([
      qc.invalidateQueries({ queryKey: ["admin-live-schedules"] }),
      qc.invalidateQueries({ queryKey: ["routine-live-exams"] }),
    ]);
  };

  const saveSchedule = async (goLiveNow: boolean) => {
    if (!selectedEvent || !user?.id) return void toast.error("প্রথমে Routine Test নির্বাচন করো।");
    if (!eventsQuery.data?.programPublished || selectedEvent.status !== "published") {
      return void toast.error("আগে Program এবং Routine Test Publish করো।");
    }
    if (!startDate) return void toast.error("পরীক্ষা শুরুর তারিখ নির্বাচন করো।");
    if (mcqMinutes < 1 || writtenMinutes < 1 || mcqMinutes > 240 || writtenMinutes > 360 || graceMinutes !== 10) return void toast.error("MCQ ১–২৪০, Written ১–৩৬০ এবং Upload Grace ০–৬০ মিনিটের মধ্যে রাখো।");
    const counts = questionCountsQuery.data;
    if (!counts) return void toast.error("Question count যাচাই হচ্ছে; একটু পরে আবার চেষ্টা করো।");
    if (counts.mcq !== selectedEvent.mcq_required || counts.cq !== selectedEvent.cq_total || counts.short !== selectedEvent.short_total) {
      return void toast.error(`প্রশ্নসংখ্যা মিলছে না। প্রয়োজন: MCQ ${selectedEvent.mcq_required}, CQ ${selectedEvent.cq_total}, Short ${selectedEvent.short_total}; যুক্ত আছে: MCQ ${counts.mcq}, CQ ${counts.cq}, Short ${counts.short}।`);
    }
    if (!startDate || !deadlineDate || !startTime || !deadlineTime) return void toast.error("Start ও Last Join-এর তারিখ-সময় পূরণ করো।");
    const startsAt = goLiveNow ? new Date() : new Date(startDate + "T" + startTime + ":00+06:00");
    const endsAt = new Date(deadlineDate + "T" + deadlineTime + ":00+06:00");
    if (!Number.isFinite(startsAt.getTime()) || !Number.isFinite(endsAt.getTime()) || startsAt.getTime() >= endsAt.getTime()) return void toast.error("Last Join Deadline অবশ্যই Start Time-এর পরে হতে হবে।");
    if (!goLiveNow && startsAt.getTime() <= Date.now()) return void toast.error("অতীতের Start Time দেওয়া যাবে না; এখনই Live করতে 'এখনই Live' চাপো।");
    if (endsAt.getTime() <= Date.now()) return void toast.error("Last Join Deadline ভবিষ্যতের সময় হতে হবে।");
    const duration = mcqMinutes + writtenMinutes;
    setBusy(true);
    try {
      const payload = {
        title: `${selectedEvent.subject_bn} · ${selectedEvent.set_label || "Set " + (selectedEvent.set_no ?? 1)} · Step ${selectedEvent.stage} · Test ${selectedEvent.sequence_no} (${batch === "boys" ? "Boys" : "Girls"})`,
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
      const { data: existing, error: lookupError } = await db.from("live_exams")
        .select("id").eq("routine_event_id", selectedEvent.id).eq("batch", batch).maybeSingle();
      if (lookupError) throw lookupError;
      if (existing) {
        const { count, error: activeError } = await db.from("routine_exam_attempts")
          .select("id", { count: "exact", head: true })
          .eq("routine_event_id", selectedEvent.id).eq("status", "in_progress");
        if (activeError) throw activeError;
        if ((count ?? 0) > 0) throw new Error("এই পরীক্ষায় শিক্ষার্থীরা পরীক্ষা দিচ্ছে; সবাই Submit না করা পর্যন্ত Schedule বা সময় পরিবর্তন করা যাবে না।");
      }
      const result = existing
        ? await db.from("live_exams").update(payload).eq("id", existing.id).select("id").single()
        : await db.from("live_exams").insert(payload).select("id").single();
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
    const schedule = schedulesQuery.data?.find(row => row.id === id);
    if (schedule?.routine_event_id) {
      const { count, error: activeError } = await db.from("routine_exam_attempts")
        .select("id", { count: "exact", head: true })
        .eq("routine_event_id", schedule.routine_event_id).eq("status", "in_progress");
      if (activeError) return void toast.error(activeError.message);
      if ((count ?? 0) > 0) return void toast.error("শিক্ষার্থীরা এখনো পরীক্ষা দিচ্ছে; পরীক্ষা শেষ না হওয়া পর্যন্ত Cancel করা যাবে না।");
    }
    setBusy(true);
    const { error } = await db.from("live_exams").update({ status: "cancelled" }).eq("id", id);
    setBusy(false);
    if (error) return void toast.error(error.message);
    toast.success("Live Exam বাতিল করা হয়েছে।");
    await refresh();
  };

  const dateLabel = (value: string) => new Date(value).toLocaleString("bn-BD", { timeZone: "Asia/Dhaka" });

  return (
    <main className={"admin-operations-page mx-auto max-w-6xl space-y-6 px-4 py-7 sm:px-6 " + (mode === "grading" ? "is-grading-page" : "is-live-manager-page")}>
      {mode !== "grading" && <>
      <header className="admin-live-hero flex flex-wrap items-center justify-between gap-4 rounded-[2rem] border p-5 sm:p-7">
        <div className="relative z-10 max-w-2xl"><p className="text-xs font-extrabold tracking-[.18em] text-[#6476B8]">ADMIN WORKSPACE · LIVE CONTROL</p><h1 className="mt-2 font-display text-2xl font-extrabold text-[#26364D] sm:text-3xl">Live Exam Manager</h1><p className="mt-2 text-sm leading-6 text-[#61758D]">Routine থেকে পরীক্ষা নির্বাচন, schedule, publish এবং live status পরিচালনা করো—খাতা মূল্যায়ন আলাদা workspace-এ থাকবে।</p></div>
        <div className="relative z-10 flex flex-wrap gap-2"><Link to="/admin-khata-mulayon" className={btnLight}>খাতা মূল্যায়ন Workspace</Link><Link to="/admin-question-builder" className={btn}>Question Bank</Link><Link to="/admin-routine" className={btnLight}>Routine</Link></div>
      </header>

      <AdminExamNotificationSettings />

      <section className={card + " space-y-4 rounded-2xl border border-border/70 p-4 sm:p-6"}>
        <div className="flex items-center gap-2"><Radio className="h-5 w-5 text-primary"/><h2 className="font-display text-lg font-extrabold">নতুন Live Exam Schedule</h2></div>
        {eventsQuery.isLoading ? <p role="status">Routine লোড হচ্ছে…</p> : eventsQuery.error ? <p role="alert" className="text-sm text-destructive">{eventsQuery.error.message}</p> : <>
          <label className="block text-sm font-bold">Routine Test নির্বাচন করো
            <select className={input + " mt-2"} value={eventId} onChange={event => setEventId(event.target.value)}>
              <option value="">বিষয় / Test নির্বাচন করো</option>
              {(eventsQuery.data?.events ?? []).map(event => <option key={event.id} value={event.id}>Step {event.stage} · Test {event.sequence_no} · {event.subject_bn} · {event.set_label || "Set " + (event.set_no ?? 1)} ({event.status === "published" ? "Published" : "Draft"})</option>)}
            </select>
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-sm font-bold">Batch<select className={input + " mt-2"} value={batch} onChange={event => setBatch(event.target.value as "girls" | "boys")}><option value="boys">Boys' Batch</option><option value="girls">Girls' Batch</option></select></label>
            <label className="block text-sm font-bold">Start Date<input type="date" className={input + " mt-2"} value={startDate} onChange={event => setStartDate(event.target.value)}/></label>
            <label className="block text-sm font-bold">Start Time<input type="time" className={input + " mt-2"} value={startTime} onChange={event => setStartTime(event.target.value)}/></label>
            <label className="block text-sm font-bold">Last Join Date<input type="date" className={input + " mt-2"} value={deadlineDate} onChange={event => setDeadlineDate(event.target.value)}/></label>
            <label className="block text-sm font-bold">Last Join Time<input type="time" className={input + " mt-2"} value={deadlineTime} onChange={event => setDeadlineTime(event.target.value)}/></label>
          </div>
          <p className="rounded-xl border border-primary/20 bg-primary/5 p-3 text-xs leading-5 text-muted-foreground">শিক্ষার্থীরা Start Time থেকে Deadline-এর মধ্যে যেকোনো সময় পরীক্ষা শুরু করতে পারবে। একবার শুরু করলে MCQ + Written + Grace-এর নিজস্ব সময় পাবে; Deadline পেরোলেও চলমান পরীক্ষা বন্ধ হবে না।</p>
          <div className="grid gap-3 sm:grid-cols-3">
            <label className="block text-sm font-bold">MCQ সময় (মিনিট)
              <input type="number" min={1} max={240} className={input + " mt-2"} value={mcqMinutes} onChange={event => setMcqMinutes(Number(event.target.value))}/>
            </label>
            <label className="block text-sm font-bold">Written সময় (মিনিট)
              <input type="number" min={1} max={360} className={input + " mt-2"} value={writtenMinutes} onChange={event => setWrittenMinutes(Number(event.target.value))}/>
            </label>
            <label className="block text-sm font-bold">Upload Grace (মিনিট)
              <input type="number" min={10} max={10} readOnly className={input + " mt-2"} value={10}/>
            </label>
          </div>
          {selectedEvent && <div className="rounded-xl border border-border bg-muted/40 p-3 text-sm">
            <p><strong>Routine Date (Reference):</strong> {scheduledDate || "তারিখ নির্ধারিত নেই"}</p>
            <p><strong>মোট পরীক্ষা:</strong> {mcqMinutes + writtenMinutes} মিনিট · MCQ {mcqMinutes} + Written {writtenMinutes} · Upload Grace {graceMinutes} মিনিট · <strong>পূর্ণমান:</strong> {selectedEvent.total_marks ?? "—"}</p>
            <p><strong>Question status:</strong> {questionCountsQuery.isLoading ? "যাচাই হচ্ছে…" : questionCountsQuery.data ? `MCQ ${questionCountsQuery.data.mcq}/${selectedEvent.mcq_required} · CQ ${questionCountsQuery.data.cq}/${selectedEvent.cq_total} · Short ${questionCountsQuery.data.short}/${selectedEvent.short_total}` : "Question count পাওয়া যায়নি"}</p>
          </div>}
          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={busy || !selectedEvent || !scheduledDate} onClick={() => void saveSchedule(false)} className={btn}><CalendarClock className="h-4 w-4"/> Schedule & Publish</button>
            <button type="button" disabled={busy || !selectedEvent} onClick={() => void saveSchedule(true)} className={btnLight}><Radio className="h-4 w-4"/> এখনই Live করো</button>
          </div>
          <p className="text-xs leading-5 text-muted-foreground">Schedule Publish করলে নির্ধারিত ভবিষ্যৎ সময়ে পরীক্ষা শুরু হবে। অতীতের Routine Date হলেও “এখনই Live করো” চাপলে পরীক্ষা সঙ্গে সঙ্গে চালু হবে; Last Join সময় ভবিষ্যতের হতে হবে।</p>
        </>}
      </section>

      <section className={card + " admin-schedule-list rounded-2xl border border-border/70 p-4 sm:p-6"}>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2"><div><p className="text-xs font-bold tracking-[.14em] text-[#7484A4]">SCHEDULE OVERVIEW</p><h2 className="mt-1 font-display text-lg font-extrabold">প্রকাশিত / Scheduled Live Exams</h2></div><span className="rounded-full bg-[#E8EDFF] px-3 py-1.5 text-xs font-extrabold text-[#586CC1]">{schedulesQuery.data?.length ?? 0}টি Schedule</span></div>
        {schedulesQuery.isLoading ? <p role="status">Schedule লোড হচ্ছে…</p> : schedulesQuery.error ? <p role="alert" className="text-sm text-destructive">{schedulesQuery.error.message}</p> : schedulesQuery.data?.length ? <div className="grid gap-3">
          {schedulesQuery.data.map(schedule => <article key={schedule.id} className="rounded-xl border border-border p-3 sm:p-4">
            <div className="flex flex-wrap items-center justify-between gap-2"><div><h3 className="font-bold">{schedule.title}</h3><p className="mt-1 text-xs text-muted-foreground">{schedule.batch === "boys" ? "Boys' Batch" : "Girls' Batch"} · {schedule.duration_minutes} মিনিট</p></div><span className="rounded-full bg-secondary px-3 py-1 text-xs font-bold">{schedule.status}</span></div>
            <p className="mt-2 flex items-center gap-2 text-xs text-muted-foreground"><Clock3 className="h-3.5 w-3.5"/> {dateLabel(schedule.starts_at)} – {dateLabel(schedule.ends_at)}</p>
            {schedule.status === "published" && <button type="button" disabled={busy} onClick={() => void cancelSchedule(schedule.id)} className="mt-3 inline-flex items-center gap-2 rounded-lg border border-destructive/30 px-3 py-2 text-xs font-bold text-destructive"><XCircle className="h-4 w-4"/> Cancel Schedule</button>}
          </article>)}
        </div> : <p className="text-sm text-muted-foreground">এখনো কোনো Live Exam Schedule করা হয়নি।</p>}
      </section>
      </>}
      {mode !== "manager" && <section id="answer-review" className={card + " admin-grading-workspace scroll-mt-24 rounded-[1.75rem] border border-border/70 p-4 sm:p-6"}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="admin-grading-hero w-full rounded-[1.5rem] border p-5 sm:p-6"><p className="text-[11px] font-extrabold tracking-[.18em] text-[#6E68B5]">SMART EXAMINER · AI ASSISTED</p><div className="mt-2 flex flex-wrap items-start justify-between gap-3"><div><h1 className="font-display text-2xl font-extrabold text-[#26364D] sm:text-3xl">খাতা মূল্যায়ন কেন্দ্র</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-[#61758D]">শিক্ষার্থীর জমা দেওয়া CQ, SQ ও Topic উত্তরপত্র যাচাই, Gemini-এর সহায়ক মূল্যায়ন, নম্বর সম্পাদনা এবং ফল প্রকাশ—সব এক জায়গায়।</p></div><Link to="/admin-live-exams" className="rounded-xl border border-white/80 bg-white/75 px-4 py-2.5 text-sm font-bold text-[#465A79] shadow-sm">← Live Exam Manager</Link></div><p className="mt-4 rounded-xl border border-amber-200/80 bg-amber-50/80 px-3 py-2.5 text-xs leading-5 text-amber-900">নিরাপত্তা: Gemini নম্বরের খসড়া প্রস্তাব করে মাত্র। শিক্ষক যাচাই ছাড়া কোনো ফল প্রকাশ হবে না। AI-তে পাঠানোর আগে খাতার পরিচয়-তথ্য ঢেকে রাখো।</p></div>
          <div className="flex flex-wrap items-center gap-2"><span className="rounded-full bg-[#E8EDFF] px-3 py-1.5 text-xs font-extrabold text-[#586CC1]">{submissionsQuery.data?.length ?? 0} জমা</span><button type="button" disabled={busy} onClick={() => void finalizeExpiredAttempts()} className={btnLight}>Expired Finalize</button><button type="button" disabled={submissionsQuery.isFetching} onClick={() => void qc.invalidateQueries({queryKey:["admin-routine-live-submissions"]})} className={btnLight}>↻ Refresh</button></div>
        </div>
        <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
          <div className="admin-stat-card stat-lavender"><span>মোট জমা</span><strong>{submissionsQuery.data?.length ?? 0}</strong></div>
          <div className="admin-stat-card stat-amber"><span>মূল্যায়ন বাকি</span><strong>{(submissionsQuery.data ?? []).filter((row: any) => row.status !== "graded").length}</strong></div>
          <div className="admin-stat-card stat-mint"><span>মূল্যায়ন সম্পন্ন</span><strong>{(submissionsQuery.data ?? []).filter((row: any) => row.status === "graded").length}</strong></div>
          <div className="admin-stat-card stat-sky"><span>বর্তমান Filter</span><strong>{filteredSubmissions.length}</strong></div>
        </div>
        <div className="admin-review-toolbar mt-4 grid gap-2 sm:grid-cols-[minmax(0,1fr)_190px]">
          <input value={reviewSearch} onChange={event => setReviewSearch(event.target.value)} className={input + " min-w-0"} placeholder="শিক্ষার্থী, বিষয় বা User ID দিয়ে খুঁজুন…"/>
          <select value={reviewStatus} onChange={event => setReviewStatus(event.target.value as "all" | "pending" | "graded")} className={input}><option value="all">সব Submission</option><option value="pending">মূল্যায়ন বাকি</option><option value="graded">মূল্যায়ন সম্পন্ন</option></select>
        </div>
        {submissionsQuery.isLoading ? <p className="py-5 text-sm text-muted-foreground">Submission লোড হচ্ছে…</p>
        : submissionsQuery.error ? <p role="alert" className="py-5 text-sm text-destructive">{submissionsQuery.error.message}</p>
        : !submissionsQuery.data?.length ? <p className="py-5 text-sm text-muted-foreground">এখনো কোনো Live Exam উত্তর জমা হয়নি।</p>
        : selectedReviewId ? <div className="mt-4 space-y-4">
          {submissionsQuery.data.filter(row => row.id === selectedReviewId).map(row => {
            const draft = gradeDraftFor(row);
            const maxCqEach = Number(row.event?.cq_marks ?? 0) > 0
              ? Number(row.event.cq_marks) / Math.max(1, Number(row.event?.cq_attempt ?? row.cqs.length)) : 10;
            const maxShortEach = (question: any) => Number(question.marks ?? 0) > 0
              ? Number(question.marks) : (Number(row.event?.short_marks ?? 0) > 0
                ? Number(row.event.short_marks) / Math.max(1, Number(row.event?.short_attempt ?? row.shorts.length)) : 2);
            const jumpTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
            return <article key={row.id} className="space-y-4">
              <div className="sticky top-2 z-30 rounded-2xl border border-primary/25 bg-card/95 p-3 shadow-lg backdrop-blur">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold uppercase tracking-wide text-primary">Smart Examiner Workspace</p>
                    <h3 className="truncate font-extrabold">{row.studentName || row.user_id}</h3>
                    <p className="text-xs text-muted-foreground">{row.event?.subject_bn ?? "Routine Exam"} · Step {row.event?.stage ?? "—"} · Test {row.event?.sequence_no ?? "—"} · {row.status}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-lg bg-primary/10 px-3 py-2 text-xs font-extrabold text-primary">MCQ {row.mcqScore}</span>
                    <button type="button" onClick={() => setSelectedReviewId(null)} className={btnLight}>← তালিকায় ফিরুন</button>
                  </div>
                </div>
                <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
                  {row.mcqs.map((q: any, index: number) => <button key={q.id} type="button" onClick={() => jumpTo("review-mcq-" + q.id)} className="shrink-0 rounded-full border border-indigo-300 bg-indigo-50 px-3 py-1.5 text-xs font-bold text-indigo-800">MCQ {index + 1}</button>)}
                  {row.cqs.map((q: any, index: number) => <button key={q.id} type="button" onClick={() => jumpTo("review-cq-" + q.id)} className="shrink-0 rounded-full border border-border bg-background px-3 py-1.5 text-xs font-bold">CQ {index + 1}</button>)}
                  {row.shorts.map((q: any, index: number) => <button key={q.id} type="button" onClick={() => jumpTo("review-sq-" + q.id)} className="shrink-0 rounded-full border border-border bg-background px-3 py-1.5 text-xs font-bold">SQ {index + 1}</button>)}
                  {row.topics?.map((topic: any, index: number) => <button key={topic.id} type="button" onClick={() => jumpTo("review-topic-" + topic.id)} className="shrink-0 rounded-full border border-violet-300 bg-violet-50 px-3 py-1.5 text-xs font-bold text-violet-800">{topic.title}</button>)}
                </div>
                <p className="mt-1 text-[11px] text-muted-foreground">প্রশ্নে চাপ দিলে সরাসরি সেই প্রশ্ন ও উত্তরপত্রে যাবে। প্রতিটি প্রশ্নের উত্তর, মার্কিং ও নম্বর একই কার্ডে রাখা হয়েছে।</p>
              </div>

              <div className="grid gap-3 sm:grid-cols-4">
                <div className="rounded-xl border border-indigo-200 bg-indigo-50/70 p-3"><p className="text-xs text-indigo-700">MCQ · Auto Mark</p><p className="text-xl font-black text-indigo-950">{row.mcqScore} / {row.event?.mcq_marks ?? "—"}</p><p className="mt-1 text-[11px] text-indigo-700">{row.correct}/{row.event?.mcq_required ?? row.mcqs.length} সঠিক · {row.answered}টি উত্তর</p></div>
                <div className="rounded-xl border border-border bg-muted/30 p-3"><p className="text-xs text-muted-foreground">Written Questions</p><p className="text-xl font-black">{row.cqs.length} CQ · {row.shorts.length} SQ · {row.topics?.length??0} Written</p></div>
                <div className="rounded-xl border border-border bg-muted/30 p-3"><p className="text-xs text-muted-foreground">মোট প্রশ্ন</p><p className="text-xl font-black">{row.mcqs.length + row.cqs.length + row.shorts.length + (row.topics?.length??0)}</p></div>
                <div className="rounded-xl border border-border bg-muted/30 p-3"><p className="text-xs text-muted-foreground">পূর্ণমান</p><p className="text-xl font-black">{row.event?.total_marks ?? "—"}</p></div>
              </div>

              <section className="overflow-hidden rounded-2xl border border-indigo-200 bg-card shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-indigo-200 bg-indigo-50/70 p-3">
                  <div><h4 className="font-extrabold text-indigo-950">MCQ মূল্যায়ন · শিক্ষার্থীর নির্বাচিত উত্তর</h4><p className="mt-1 text-xs text-indigo-800">সব MCQ-এর প্রশ্ন, চারটি অপশন, শিক্ষার্থীর উত্তর ও Answer Key দেখানো হচ্ছে</p></div>
                  <span className="rounded-full bg-white px-3 py-1 text-xs font-extrabold text-indigo-900">{row.correct}/{row.mcqs.length} সঠিক</span>
                </div>
                <div className="space-y-3 p-3">
                  {row.mcqs.map((q: any, index: number) => {
                    const picked = q.picked;
                    const correct = q.correct;
                    const isCorrect = picked !== null && correct !== null && picked === correct;
                    return <article id={"review-mcq-" + q.id} key={q.id} className="scroll-mt-36 rounded-xl border border-border bg-background p-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-sm font-extrabold">MCQ {index + 1}</p>
                        <span className={"rounded-full px-2.5 py-1 text-[11px] font-extrabold " + (correct === null ? "bg-amber-100 text-amber-900" : picked === null ? "bg-muted text-muted-foreground" : isCorrect ? "bg-emerald-100 text-emerald-800" : "bg-rose-100 text-rose-800")}>{correct === null ? "Answer Key নেই" : picked === null ? "উত্তর দেয়নি" : isCorrect ? "সঠিক" : "ভুল"}</span>
                      </div>
                      <div className="mt-2 text-sm font-semibold leading-7"><MathText>{q.question}</MathText></div>
                      <div className="mt-2 grid gap-2 sm:grid-cols-2">
                        {(q.options ?? []).map((option: string, optionIndex: number) => <div key={optionIndex} className={"rounded-lg border p-2.5 text-sm " + (optionIndex === correct ? "border-emerald-400 bg-emerald-50 text-emerald-950" : optionIndex === picked ? "border-rose-400 bg-rose-50 text-rose-950" : "border-border bg-muted/20")}>
                          <span className="font-extrabold">{(q.option_labels?.[optionIndex]??["ক","খ","গ","ঘ","ঙ","চ"][optionIndex]??String(optionIndex+1))}.</span> <MathText>{option}</MathText>
                          {optionIndex === picked && <span className="ml-2 text-[11px] font-extrabold text-rose-700">শিক্ষার্থীর উত্তর</span>}
                          {optionIndex === correct && <span className="ml-2 text-[11px] font-extrabold text-emerald-700">সঠিক উত্তর</span>}
                        </div>)}
                      </div>
                      {q.explanation?.trim() && <div className="mt-2 rounded-lg bg-muted/40 p-3 text-sm"><p className="font-extrabold">ব্যাখ্যা</p><div className="mt-1 whitespace-pre-wrap leading-6"><MathText as="div">{q.explanation}</MathText></div></div>}
                    </article>;
                  })}
                  {!row.mcqs.length && <p className="py-5 text-center text-sm text-muted-foreground">এই পরীক্ষায় MCQ পাওয়া যায়নি।</p>}
                </div>
              </section>

              {row.cqs.map((q: any, index: number) => {
                const answerFiles = row.files.filter((file: any) => file.section === "cq" && file.question_id === q.id);
                const rawMark = draft.marks[q.id] ?? "";
                return <section id={"review-cq-" + q.id} key={q.id} className="scroll-mt-36 overflow-hidden rounded-2xl border border-primary/20 bg-card shadow-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-primary/5 p-3">
                    <div><p className="text-xs font-extrabold text-primary">CREATIVE QUESTION · CQ {index + 1}</p><p className="text-[11px] text-muted-foreground">পূর্ণমান {maxCqEach}</p></div>
                    <button type="button" disabled={!!aiBusyQuestionId || busy || !answerFiles.length || !q.solution?.trim()} onClick={() => void evaluateWrittenQuestion(row, q.id, "cq", maxCqEach, q.stem + "\n" + (q.parts ?? []).join("\n"), q.solution ?? "", answerFiles)} className={btnLight + " inline-flex items-center gap-1.5"}><Sparkles className="h-4 w-4"/>{aiBusyQuestionId === q.id ? "মূল্যায়ন হচ্ছে…" : "Gemini মূল্যায়ন"}</button>
                    <label className="flex items-center gap-2 text-sm font-bold">প্রাপ্ত নম্বর
                      <input type="number" min={0} max={maxCqEach} step="0.5" value={rawMark} onChange={e => setGradeDrafts(p => ({ ...p, [row.id]: { ...draft, marks: { ...draft.marks, [q.id]: e.target.value } } }))} className={input + " w-24 text-center text-lg font-extrabold"}/>
                      <span className="text-xs text-muted-foreground">/ {maxCqEach}</span>
                    </label>
                  </div>
                  <div className="grid gap-3 p-3 lg:grid-cols-[minmax(260px,0.85fr)_minmax(0,1.4fr)]">
                    <div className="space-y-3">
                      <div className="rounded-xl border border-border bg-muted/20 p-3">
                        <p className="mb-2 text-xs font-extrabold text-foreground">প্রশ্ন ও উদ্দীপক</p>
                        <div className="whitespace-pre-wrap text-sm font-semibold leading-7"><MathText as="div">{q.stem}</MathText></div>
                        <div className="mt-3 space-y-2 border-t border-border pt-3 text-sm">
                          {q.parts?.map((part: string, partIndex: number) => <p key={partIndex} className="flex gap-2"><strong className="w-5 shrink-0">{(q.part_labels?.[partIndex]??["ক","খ","গ","ঘ","ঙ","চ"][partIndex]??String(partIndex+1))}.</strong><span><MathText>{part}</MathText></span></p>)}
                        </div>
                      </div>
                      {q.solution && <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-3 text-sm"><p className="font-extrabold text-emerald-800">আদর্শ সমাধান</p><div className="mt-1 whitespace-pre-wrap leading-7"><MathText as="div">{q.solution}</MathText></div></div>}
                    </div>
                    <div className="min-w-0 space-y-3">
                      <div className="flex items-center justify-between gap-2"><p className="text-sm font-extrabold">শিক্ষার্থীর উত্তরপত্র</p><span className="rounded-full bg-muted px-2 py-1 text-[11px] font-bold">{answerFiles.length}টি ফাইল</span></div>
                      {answerFiles.length ? answerFiles.map((file: any, fileIndex: number) => <div key={file.id} className="rounded-xl border border-border bg-muted/20 p-2">
                        <div className="mb-2 flex flex-wrap items-center justify-between gap-2"><p className="break-all text-xs font-bold">{file.file_name}</p><span className="text-[11px] text-muted-foreground">ছবি {fileIndex + 1}/{answerFiles.length}</span></div>
                        {file.content_type?.startsWith("image/") ? <a href={file.url} target="_blank" rel="noreferrer" className="block"><img src={file.url} loading="lazy" decoding="async" alt={"CQ " + (index + 1) + " answer " + (fileIndex + 1)} className="max-h-[68vh] w-full rounded-lg bg-white object-contain"/></a> : <a href={file.url} target="_blank" rel="noreferrer" className="inline-flex rounded-lg bg-background px-3 py-2 text-xs font-bold text-primary underline">PDF খুলে দেখুন · {file.file_name}</a>}
                        {file.content_type?.startsWith("image/") && <button type="button" disabled={busy} onClick={() => setEditingFileId(editingFileId === file.id ? null : file.id)} className="mt-2 w-full rounded-lg border border-primary/40 bg-primary/5 p-2.5 text-xs font-extrabold text-primary">{editingFileId === file.id ? "Marking Editor বন্ধ করুন" : "✍️ এই খাতার ছবিতে সরাসরি Marking করুন"}</button>}
                        {!file.content_type?.startsWith("image/") && <label className="mt-2 flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-primary/40 p-2 text-xs font-bold text-primary"><FileUp className="h-4 w-4"/> Marked PDF Upload<input type="file" accept=".pdf,application/pdf" className="sr-only" disabled={busy} onChange={e => { const selected = e.target.files?.[0]; if (selected) void uploadReviewCopy(row, file, selected); e.target.value = ""; }}/></label>}
                        {editingFileId === file.id && file.content_type?.startsWith("image/") && <AnswerSheetAnnotator src={file.url} fileName={file.file_name} initialStrokes={Array.isArray(file.review_annotations) ? file.review_annotations as AnswerStroke[] : []} onDraftChange={strokes => saveReviewAnnotations(row.id, file.id, strokes)} onSave={marked => { void uploadReviewCopy(row, file, marked); }} saving={savingReviewFileId === file.id}/>}
                        {file.reviewUrl && <a href={file.reviewUrl} target="_blank" rel="noreferrer" className="mt-2 block rounded-lg bg-emerald-500/10 p-2 text-xs font-bold text-emerald-800 underline">শিক্ষকের চিহ্নিত কপি দেখুন</a>}
                      </div>) : <p className="rounded-xl border border-dashed border-border p-5 text-center text-xs text-muted-foreground">এই CQ-এর কোনো উত্তরপত্র পাওয়া যায়নি।</p>}
                    </div>
                  </div>
                </section>;
              })}

              {row.shorts.map((q: any, index: number) => {
                const answerFiles = row.files.filter((file: any) => file.section === "short" && file.question_id === q.id);
                const max = maxShortEach(q);
                const rawMark = draft.marks[q.id] ?? "";
                return <section id={"review-sq-" + q.id} key={q.id} className="scroll-mt-36 overflow-hidden rounded-2xl border border-sky-500/20 bg-card shadow-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-sky-500/5 p-3">
                    <div><p className="text-xs font-extrabold text-sky-700">SHORT QUESTION · SQ {index + 1}</p><p className="text-[11px] text-muted-foreground">পূর্ণমান {max}</p></div>
                    <button type="button" disabled={!!aiBusyQuestionId || busy || !answerFiles.length || !q.answer?.trim()} onClick={() => void evaluateWrittenQuestion(row, q.id, "short", max, q.question, q.answer ?? "", answerFiles)} className={btnLight + " inline-flex items-center gap-1.5"}><Sparkles className="h-4 w-4"/>{aiBusyQuestionId === q.id ? "মূল্যায়ন হচ্ছে…" : "Gemini মূল্যায়ন"}</button>
                    <label className="flex items-center gap-2 text-sm font-bold">প্রাপ্ত নম্বর
                      <input type="number" min={0} max={max} step="0.5" value={rawMark} onChange={e => setGradeDrafts(p => ({ ...p, [row.id]: { ...draft, marks: { ...draft.marks, [q.id]: e.target.value } } }))} className={input + " w-24 text-center text-lg font-extrabold"}/>
                      <span className="text-xs text-muted-foreground">/ {max}</span>
                    </label>
                  </div>
                  <div className="grid gap-3 p-3 lg:grid-cols-[minmax(260px,0.85fr)_minmax(0,1.4fr)]">
                    <div className="space-y-3">
                      <div className="rounded-xl border border-border bg-muted/20 p-3"><p className="mb-2 text-xs font-extrabold">প্রশ্ন</p><div className="text-sm font-semibold leading-7"><MathText>{q.question}</MathText></div></div>
                      {q.answer && <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-3 text-sm"><p className="font-extrabold text-emerald-800">আদর্শ উত্তর</p><div className="mt-1 whitespace-pre-wrap leading-7"><MathText as="div">{q.answer}</MathText></div></div>}
                    </div>
                    <div className="min-w-0 space-y-3">
                      <div className="flex items-center justify-between gap-2"><p className="text-sm font-extrabold">শিক্ষার্থীর উত্তরপত্র</p><span className="rounded-full bg-muted px-2 py-1 text-[11px] font-bold">{answerFiles.length}টি ফাইল</span></div>
                      {answerFiles.length ? answerFiles.map((file: any, fileIndex: number) => <div key={file.id} className="rounded-xl border border-border bg-muted/20 p-2">
                        <div className="mb-2 flex flex-wrap items-center justify-between gap-2"><p className="break-all text-xs font-bold">{file.file_name}</p><span className="text-[11px] text-muted-foreground">ছবি {fileIndex + 1}/{answerFiles.length}</span></div>
                        {file.content_type?.startsWith("image/") ? <a href={file.url} target="_blank" rel="noreferrer" className="block"><img src={file.url} alt={"SQ " + (index + 1) + " answer " + (fileIndex + 1)} className="max-h-[68vh] w-full rounded-lg bg-white object-contain"/></a> : <a href={file.url} target="_blank" rel="noreferrer" className="inline-flex rounded-lg bg-background px-3 py-2 text-xs font-bold text-primary underline">PDF খুলে দেখুন · {file.file_name}</a>}
                        {file.content_type?.startsWith("image/") && <button type="button" disabled={busy} onClick={() => setEditingFileId(editingFileId === file.id ? null : file.id)} className="mt-2 w-full rounded-lg border border-primary/40 bg-primary/5 p-2.5 text-xs font-extrabold text-primary">{editingFileId === file.id ? "Marking Editor বন্ধ করুন" : "✍️ এই খাতার ছবিতে সরাসরি Marking করুন"}</button>}
                        {!file.content_type?.startsWith("image/") && <label className="mt-2 flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-primary/40 p-2 text-xs font-bold text-primary"><FileUp className="h-4 w-4"/> Marked PDF Upload<input type="file" accept=".pdf,application/pdf" className="sr-only" disabled={busy} onChange={e => { const selected = e.target.files?.[0]; if (selected) void uploadReviewCopy(row, file, selected); e.target.value = ""; }}/></label>}
                        {editingFileId === file.id && file.content_type?.startsWith("image/") && <AnswerSheetAnnotator src={file.url} fileName={file.file_name} initialStrokes={Array.isArray(file.review_annotations) ? file.review_annotations as AnswerStroke[] : []} onDraftChange={strokes => saveReviewAnnotations(row.id, file.id, strokes)} onSave={marked => { void uploadReviewCopy(row, file, marked); }} saving={savingReviewFileId === file.id}/>}
                        {file.reviewUrl && <a href={file.reviewUrl} target="_blank" rel="noreferrer" className="mt-2 block rounded-lg bg-emerald-500/10 p-2 text-xs font-bold text-emerald-800 underline">শিক্ষকের চিহ্নিত কপি দেখুন</a>}
                      </div>) : <p className="rounded-xl border border-dashed border-border p-5 text-center text-xs text-muted-foreground">এই SQ-এর কোনো উত্তরপত্র পাওয়া যায়নি।</p>}
                    </div>
                  </div>
                </section>;
              })}

              {row.topics?.map((topic: any, index: number) => {
                const answerFiles = row.files.filter((file: any) => file.section === "topic" && file.topic_id === topic.id);
                const guide = topicGuideFor(topic);
                const rawMark = draft.marks[topic.id] ?? "";
                const max = Number(guide.maxMarks);
                return <section id={"review-topic-" + topic.id} key={topic.id} className="scroll-mt-36 overflow-hidden rounded-2xl border border-violet-500/20 bg-card shadow-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-violet-500/5 p-3">
                    <div><p className="text-xs font-extrabold text-violet-700">TOPIC · {index + 1}</p><h4 className="font-extrabold">{topic.title}</h4><p className="text-[11px] text-muted-foreground">{answerFiles.length}টি উত্তর ফাইল</p></div>
                    <button type="button" disabled={!!aiBusyQuestionId || busy || !answerFiles.length || !guide.modelAnswer.trim() || !Number.isFinite(max) || max <= 0} onClick={() => void evaluateWrittenQuestion(row, topic.id, "topic", max, guide.questionText.trim() || topic.title, guide.modelAnswer, answerFiles)} className={btnLight + " inline-flex items-center gap-1.5"}><Sparkles className="h-4 w-4"/>{aiBusyQuestionId === topic.id ? "মূল্যায়ন হচ্ছে…" : "Gemini মূল্যায়ন"}</button>
                    <label className="flex items-center gap-2 text-sm font-bold">প্রাপ্ত নম্বর
                      <input type="number" min={0} max={Number.isFinite(max) ? max : 100} step="0.5" value={rawMark} onChange={e => setGradeDrafts(p => ({ ...p, [row.id]: { ...draft, marks: { ...draft.marks, [topic.id]: e.target.value } } }))} className={input + " w-24 text-center text-lg font-extrabold"}/>
                      <span className="text-xs text-muted-foreground">/ {Number.isFinite(max) && max > 0 ? max : "—"}</span>
                    </label>
                  </div>
                  <div className="grid gap-3 p-3 lg:grid-cols-2">
                    <div className="space-y-2">
                      <label className="block text-xs font-bold">প্রশ্ন / নির্দেশনা
                        <textarea rows={3} value={guide.questionText} onChange={e => setTopicGuideDrafts(p => ({ ...p, [topic.id]: { ...guide, questionText: e.target.value } }))} className={input + " mt-1 w-full"} placeholder="এই Topic-এর task, question বা instruction লিখো"/>
                      </label>
                      <label className="block text-xs font-bold">আদর্শ উত্তর / Marking Guide
                        <textarea rows={5} value={guide.modelAnswer} onChange={e => setTopicGuideDrafts(p => ({ ...p, [topic.id]: { ...guide, modelAnswer: e.target.value } }))} className={input + " mt-1 w-full"} placeholder="গ্রহণযোগ্য উত্তর, key points ও marking criteria লিখো"/>
                      </label>
                      <div className="flex flex-wrap items-end gap-2">
                        <label className="block text-xs font-bold">পূর্ণমান
                          <input type="number" min={0.5} max={100} step="0.5" value={guide.maxMarks} onChange={e => setTopicGuideDrafts(p => ({ ...p, [topic.id]: { ...guide, maxMarks: e.target.value } }))} className={input + " mt-1 w-28"}/>
                        </label>
                        <button type="button" disabled={busy} onClick={() => void saveTopicGuide(topic)} className={btnLight}>Marking Guide Save</button>
                      </div>
                      <p className="text-[11px] text-muted-foreground">Guide Save করার পর Gemini মূল্যায়ন চালাও। AI নম্বর কেবল প্রস্তাব করবে; শিক্ষক যাচাই করবেন।</p>
                    </div>
                    <div className="min-w-0 space-y-2">
                      <p className="text-sm font-extrabold">শিক্ষার্থীর Topic উত্তরপত্র</p>
                      {answerFiles.length ? answerFiles.map((file: any, fileIndex: number) => <div key={file.id} className="rounded-xl border border-border bg-muted/20 p-2">
                        <p className="mb-2 break-all text-xs font-bold">{file.file_name} · {fileIndex + 1}/{answerFiles.length}</p>
                        {file.content_type?.startsWith("image/") ? <a href={file.url} target="_blank" rel="noreferrer" className="block"><img src={file.url} loading="lazy" alt={topic.title + " answer " + (fileIndex + 1)} className="max-h-[68vh] w-full rounded-lg bg-white object-contain"/></a> : <a href={file.url} target="_blank" rel="noreferrer" className="inline-flex rounded-lg bg-background px-3 py-2 text-xs font-bold text-primary underline">PDF খুলে দেখুন · {file.file_name}</a>}
                      </div>) : <p className="rounded-xl border border-dashed border-border p-5 text-center text-xs text-muted-foreground">এই Topic-এর কোনো উত্তরপত্র পাওয়া যায়নি।</p>}
                    </div>
                  </div>
                </section>;
              })}

              {row.files.some((file: any) => (file.section === "short" && !file.question_id) || (file.section === "cq" && !row.cqs.some((q: any) => q.id === file.question_id)) || (file.section === "short" && !row.shorts.some((q: any) => q.id === file.question_id))) && <section className="rounded-xl border border-amber-300 bg-amber-50/60 p-3"><p className="font-extrabold text-amber-900">অন্যান্য / পুরোনো উত্তরপত্র</p><p className="mt-1 text-xs text-amber-800">এগুলো বর্তমানে নির্বাচিত প্রশ্নের সঙ্গে যুক্ত নয়; কোনো ফাইল মুছে ফেলা হয়নি।</p>{row.files.filter((file: any) => (file.section === "short" && !file.question_id) || (file.section === "cq" && !row.cqs.some((q: any) => q.id === file.question_id)) || (file.section === "short" && !row.shorts.some((q: any) => q.id === file.question_id))).map((file: any) => <div key={file.id} className="mt-2 rounded-lg border border-amber-200 bg-white p-2"><p className="text-xs font-bold">{file.section === "topic" ? (file.topicTitle ?? "Topic") : getRoutineExamFileLabel(file.section, -1, file.question_id)} · {file.file_name}</p>{file.content_type?.startsWith("image/") ? <img src={file.url} alt="Preserved answer sheet" className="mt-2 max-h-72 w-full rounded-lg object-contain"/> : <a href={file.url} target="_blank" rel="noreferrer" className="mt-2 inline-block text-xs font-bold text-primary underline">PDF খুলুন</a>}</div>)}</section>}

              <section className="rounded-2xl border border-border bg-card p-3 sm:p-4">
                <h4 className="font-extrabold">সামগ্রিক Feedback</h4>
                <label className="mt-2 block text-xs font-bold">শিক্ষকের মন্তব্য
                  <textarea rows={3} value={draft.feedback} onChange={e => setGradeDrafts(p => ({ ...p, [row.id]: { ...draft, feedback: e.target.value } }))} className={input + " mt-1"}/>
                </label>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs text-muted-foreground">CQ, SQ ও Topic-এর নম্বর আলাদা কার্ড থেকে দেওয়া যাবে। Draft Save করলে ফলাফল প্রকাশ হবে না।</p>
                  <div className="flex flex-wrap gap-2">
                    <button type="button" disabled={busy} onClick={() => void saveWrittenGradeDraft(row)} className={btnLight}>Save Draft</button>
                    <button type="button" disabled={busy} onClick={() => void saveWrittenGrade(row)} className={btn}>Save & Publish Result</button>
                  </div>
                </div>
              </section>
              <div className="sticky bottom-2 z-30 rounded-xl border border-primary/30 bg-card/95 p-2 shadow-xl backdrop-blur">
                <div className="flex flex-wrap gap-2"><button type="button" onClick={() => setSelectedReviewId(null)} className={btnLight + " flex-1"}>← শিক্ষার্থীদের তালিকায় ফিরে যান</button><button type="button" disabled={busy} onClick={() => void saveWrittenGradeDraft(row)} className={btnLight}>Draft Save</button><button type="button" disabled={busy} onClick={() => void saveWrittenGrade(row)} className={btn}>Publish</button></div>
              </div>
            </article>;
          })}</div> : <div className="mt-4 space-y-5">{Array.from(new Map(filteredSubmissions.map(row => [row.routine_event_id, filteredSubmissions.filter(item => item.routine_event_id === row.routine_event_id)])).entries()).map(([groupId, rows]: [string, any[]]) => { const ranked = [...rows].filter(row => row.status === "graded").sort((a,b) => Number(b.total_score ?? 0) - Number(a.total_score ?? 0)); return <section key={groupId} className="rounded-xl border border-border/70 p-3"><h3 className="mb-3 font-bold">{rows[0]?.event?.subject_bn ?? "Routine Exam"} · Step {rows[0]?.event?.stage ?? "—"} · Test {rows[0]?.event?.sequence_no ?? "—"}</h3><div className="space-y-2">{rows.map((row,index) => { const rank = row.status === "graded" ? [...new Set(ranked.map(item => Number(item.total_score ?? 0)))].sort((a,b) => b-a).indexOf(Number(row.total_score ?? 0)) + 1 : null; return <button key={row.id} type="button" onClick={() => setSelectedReviewId(row.id)} className="flex w-full flex-wrap items-center justify-between gap-3 rounded-lg border border-border p-3 text-left transition hover:border-primary/50 hover:bg-primary/5"><span className="flex min-w-0 items-center gap-3"><span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-muted text-sm font-black">{index + 1}</span><span className="min-w-0"><strong className="block truncate">{row.studentName || row.user_id}</strong><span className="text-xs text-muted-foreground">{row.status === "graded" ? "মূল্যায়ন সম্পন্ন" : "মূল্যায়ন বাকি"} · {row.submitted_at ? dateLabel(row.submitted_at) : "—"}</span></span></span><span className="text-right text-xs font-bold">{rank ? "মেধাস্থান #" + rank + " · " + row.total_score + "/" + (row.event?.total_marks ?? "—") : "খাতা দেখুন →"}</span></button>; })}</div></section>; })}</div>}
      </section>}
      {mode !== "grading" && <>
      <div className="flex items-start gap-2 rounded-xl border border-primary/20 bg-primary/5 p-3 text-xs leading-5 text-muted-foreground"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary"/> Students only see published schedules. The database also checks the published schedule before allowing a new attempt. Existing Routine Question Bank and question links are not copied or deleted.</div>
      <Link to="/admin" className="inline-flex items-center gap-2 text-sm font-bold text-primary"><CheckCircle2 className="h-4 w-4"/> Admin Dashboard</Link>
      </>}
    </main>
  );
}
