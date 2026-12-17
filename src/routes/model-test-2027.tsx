import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { CalendarDays, CheckCircle2, ChevronRight, Clock3, FileText, GraduationCap, Layers3, Target } from "lucide-react";
import { RequireAuth } from "@/hooks/use-auth";
import { useLang } from "@/lib/i18n";
import { card, meta } from "@/components/site-shell";
import { UDVASH_PROGRAM, UDVASH_ROUTINE, STAGE_META, formatRoutineDate, type RoutineStage } from "@/lib/udvash-routine";
import { supabase } from "@/integrations/supabase/client";
import type { SupabaseClient } from "@supabase/supabase-js";

export const Route = createFileRoute("/model-test-2027")({
  head: () => meta("SSC Model Test 2027", "UDVASH routine-based SSC and Dakhil model test preparation."),
  component: () => <RequireAuth><ModelTest2027 /></RequireAuth>,
});

type EventRow = {
  id:string; stage:RoutineStage; sequence_no:number; girls_exam_date:string; boys_exam_date:string;
  subject:string; subject_bn:string; syllabus:string; exam_format:string; duration_minutes:number;
  total_marks:number|null; status:string; printed_solution_sheet:boolean; set_no?:number; set_label?:string;
};
type NormalizedEvent = { id?:string; stage:RoutineStage; sequence:number; girlsDate:string; boysDate:string; subject:string; subjectBn:string; syllabus:string; format:string; durationMinutes:number; marks:number|null; setNo:number; setLabel:string };
const db = supabase as unknown as SupabaseClient;

function ModelTest2027() {
  const {t,lang}=useLang();
  const [stage,setStage]=useState<RoutineStage>(1);
  const [batch,setBatch]=useState<"girls"|"boys">("girls");
  const [subjectFilter,setSubjectFilter]=useState("all");
  const {data:remoteEvents,isLoading}=useQuery({
    queryKey:["udvash-routine-events",UDVASH_PROGRAM.slug],
    queryFn:async()=>{
      const {data:program,error:programError}=await db.from("exam_programs").select("id").eq("slug",UDVASH_PROGRAM.slug).maybeSingle();
      if(programError) throw programError;
      if(!program) return null;
      const {data,error}=await db.from("routine_events").select("id,stage,sequence_no,girls_exam_date,boys_exam_date,subject,subject_bn,syllabus,exam_format,duration_minutes,total_marks,status,printed_solution_sheet,set_no,set_label").eq("program_id",program.id).eq("status","published").order("stage").order("sequence_no");
      if(error) throw error;
      return (data??[]) as EventRow[];
    },
    staleTime:60_000,
  });
  const documentsQuery=useQuery({queryKey:["student-routine-event-documents",remoteEvents?.map(e=>e.id)],enabled:!!remoteEvents?.length,queryFn:async()=>{const ids=(remoteEvents??[]).map(e=>e.id);const {data,error}=await db.from("routine_event_documents").select("id,routine_event_id,document_type,object_path,file_name,bucket_id").in("routine_event_id",ids);if(error)throw error;if(!data?.length)return [];const {data:signed,error:signedError}=await supabase.storage.from("routine-event-documents").createSignedUrls(data.map(row=>row.object_path),3600);if(signedError)throw signedError;const signedMap=new Map((signed??[]).map(row=>[row.path,row.signedUrl]));return data.map(row=>({...row,url:signedMap.get(row.object_path)??""})).filter(row=>row.url);}});
  const documentsByEvent=new Map<string,NonNullable<typeof documentsQuery.data>>();for(const doc of documentsQuery.data??[]){const list=documentsByEvent.get(doc.routine_event_id)??[];list.push(doc);documentsByEvent.set(doc.routine_event_id,list);}
  const events:NormalizedEvent[] = remoteEvents?.length ? remoteEvents.map((e:EventRow)=>({id:e.id,stage:e.stage,sequence:e.sequence_no,girlsDate:e.girls_exam_date,boysDate:e.boys_exam_date,subject:e.subject,subjectBn:e.subject_bn,syllabus:e.syllabus,format:e.exam_format,durationMinutes:e.duration_minutes,marks:e.total_marks,setNo:e.set_no??1,setLabel:e.set_label??"Set 1"})) : UDVASH_ROUTINE.map(e=>({...e,setNo:1,setLabel:"Set 1"}));
  const filtered=useMemo(()=>events.filter(e=>e.stage===stage&&(subjectFilter==="all"||e.subject===subjectFilter)),[events,stage,subjectFilter]);
  const subjects=useMemo(()=>Array.from(new Map(events.filter(e=>e.stage===stage).map(e=>[e.subject,e.subjectBn])).entries()),[events,stage]);
  const stageMeta=STAGE_META.find(x=>x.stage===stage)!;
  const dateFor=(e:NormalizedEvent)=>batch==="girls"?e.girlsDate:e.boysDate;
  const dateLabel=(e:NormalizedEvent)=>formatRoutineDate(dateFor(e),lang);
  const title=(e:NormalizedEvent)=>e.subjectBn;
  const syllabus=(e:NormalizedEvent)=>e.syllabus;
  const format=(e:NormalizedEvent)=>e.format;
  const duration=(e:NormalizedEvent)=>e.durationMinutes;
  const marks=(e:NormalizedEvent)=>e.marks;
  const sequence=(e:NormalizedEvent)=>e.sequence;
  const remoteReady=!!remoteEvents?.length;
  return <div className="min-h-[80vh] bg-[radial-gradient(ellipse_at_top,_rgba(29,78,216,0.08),_transparent_45%)] px-4 py-7 sm:py-10">
    <div className="mx-auto max-w-6xl">
      <section className="relative mb-7 overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#081B3F] via-[#12306E] to-[#1D4ED8] p-6 text-white shadow-[0_24px_70px_-28px_rgba(8,27,63,0.65)] sm:p-9">
        <div className="pointer-events-none absolute -right-14 -top-16 h-64 w-64 rounded-full border border-white/10"/><div className="pointer-events-none absolute -right-4 top-10 h-44 w-44 rounded-full border border-white/10"/>
        <div className="relative">
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-[.16em] text-blue-100"><GraduationCap className="h-4 w-4"/> Routine-based preparation</div>
          <h1 className="font-display text-2xl font-extrabold tracking-tight !text-white sm:text-4xl">{t(UDVASH_PROGRAM.title,UDVASH_PROGRAM.titleBn)}</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 !text-blue-100 sm:text-base">{t("Follow the published routine, prepare by syllabus and practise every scheduled test in one place.","রুটিন অনুযায়ী প্রস্তুতি নাও, সিলেবাস দেখো এবং প্রতিটি নির্ধারিত পরীক্ষা এক জায়গায় অনুশীলন করো।")}</p>
          <div className="mt-6 grid grid-cols-3 gap-2 sm:max-w-xl sm:gap-3">
            {STAGE_META.map(s=><button type="button" key={s.stage} onClick={()=>{setStage(s.stage);setSubjectFilter("all");}} className={`rounded-2xl border p-3 text-left transition ${stage===s.stage?"border-white bg-white text-[#102B5D] shadow-lg":"border-white/20 bg-white/10 text-white hover:bg-white/15"}`}><span className="block text-[10px] font-bold opacity-75">STEP {s.stage}</span><span className="mt-1 block text-xl font-extrabold">{s.count}</span><span className="block text-[10px] font-semibold leading-4 sm:text-xs">{lang==="bn"?s.titleBn:s.title}</span></button>)}
            {STAGE_META.map(s=><button key={s.stage} onClick={()=>{setStage(s.stage);setSubjectFilter("all");}} className={`rounded-2xl border p-3 text-left transition ${stage===s.stage?"border-white bg-white text-[#102B5D] shadow-lg":"border-white/20 bg-white/10 text-white hover:bg-white/15"}`}><span className="block text-[10px] font-bold opacity-75">STEP {s.stage}</span><span className="mt-1 block text-xl font-extrabold">{s.count}</span><span className="block text-[10px] font-semibold leading-4 sm:text-xs">{lang==="bn"?s.titleBn:s.title}</span></button>)}
          </div>
        </div>
      </section>

      <section aria-label={t("Routine notices","রুটিনের নোটিশ")} className="mb-6 grid gap-2 sm:grid-cols-3">
        <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-3"><p className="text-xs font-extrabold text-foreground">১৬ ডিসেম্বর</p><p className="mt-1 text-xs leading-5 text-muted-foreground">{t("Victory Day holiday; no test.","বিজয় দিবস উপলক্ষে পরীক্ষা বন্ধ।")}</p><p className="mt-1 text-[10px] text-muted-foreground">১৮ ডিসেম্বর · Service Feedback Seminar</p></div>
        <div className="rounded-xl border border-blue-500/20 bg-blue-500/5 p-3"><p className="text-xs font-extrabold text-foreground">২১ জানুয়ারি ২০২৭</p><p className="mt-1 text-xs leading-5 text-muted-foreground">{t("Student–guardian online seminar.","শিক্ষার্থী–অভিভাবক অনলাইন সেমিনার।")}</p></div>
        <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-3"><p className="text-xs font-extrabold text-foreground">২১ ফেব্রুয়ারি ২০২৭</p><p className="mt-1 text-xs leading-5 text-muted-foreground">{t("International Mother Language Day holiday; no test.","আন্তর্জাতিক মাতৃভাষা দিবস উপলক্ষে পরীক্ষা বন্ধ।")}</p></div>
      </section>
      <div className="mb-5 grid gap-3 sm:grid-cols-[1fr_auto] sm:items-center">
        <div><p className="text-xs font-extrabold uppercase tracking-[.15em] text-primary">Step {stage}</p><h2 className="mt-1 font-display text-2xl font-extrabold text-foreground">{lang==="bn"?stageMeta.titleBn:stageMeta.title}</h2><p className="mt-1 text-sm text-muted-foreground">{lang==="bn"?stageMeta.descriptionBn:stageMeta.description}</p></div>
        <div className="inline-flex rounded-xl border border-border bg-card p-1 shadow-sm" aria-label={t("Select batch","ব্যাচ নির্বাচন")}>
          <button type="button" onClick={()=>setBatch("girls")} aria-pressed={batch==="girls"} className={`min-h-11 rounded-lg px-3 py-2 text-xs font-bold ${batch==="girls"?"bg-primary text-primary-foreground":"text-muted-foreground"}`}>{t("Girls' batch","মেয়েদের ব্যাচ")}</button>
          <button type="button" onClick={()=>setBatch("boys")} aria-pressed={batch==="boys"} className={`min-h-11 rounded-lg px-3 py-2 text-xs font-bold ${batch==="boys"?"bg-primary text-primary-foreground":"text-muted-foreground"}`}>{t("Boys' batch","ছেলেদের ব্যাচ")}</button>
        </div>
      </div>

      <div className="mb-5 flex flex-wrap gap-2">
        <button type="button" onClick={()=>setSubjectFilter("all")} className={`min-h-11 rounded-full border px-3 py-1.5 text-xs font-bold ${subjectFilter==="all"?"border-primary bg-primary text-primary-foreground":"border-border bg-card text-muted-foreground"}`}>{t("All subjects","সব বিষয়")}</button>
        {subjects.map(([id,name])=><button key={id} type="button" onClick={()=>setSubjectFilter(id)} className={`min-h-11 rounded-full border px-3 py-1.5 text-xs font-bold ${subjectFilter===id?"border-primary bg-primary text-primary-foreground":"border-border bg-card text-muted-foreground"}`}>{name}</button>)}
      </div>

      {isLoading&&!remoteEvents ? <div role="status" className="py-10 text-center text-sm text-muted-foreground">{t("Loading published routine…","প্রকাশিত রুটিন লোড হচ্ছে…")}</div> : null}
      {!remoteReady&&<div className="mb-4 flex items-start gap-2 rounded-xl border border-amber-500/25 bg-amber-500/5 p-3 text-xs leading-5 text-amber-800 dark:text-amber-200"><FileText className="mt-0.5 h-4 w-4 shrink-0"/><span>{t("Showing the verified static schedule because the published routine data could not be loaded. Refresh later or contact support if this continues.","প্রকাশিত অনলাইন রুটিন লোড করা যায়নি, তাই যাচাইকৃত সংরক্ষিত সূচি দেখানো হচ্ছে। পরে আবার চেষ্টা করো।")}</span></div>}
      <div className="grid gap-3">
        {filtered.map(e=><article key={e.id??`${e.stage}-${e.sequence}`} className={`${card} overflow-hidden rounded-2xl border-border/70 p-0`}>
          <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:p-5">
            <div className="flex shrink-0 items-center gap-3 sm:w-44"><span className="grid h-11 w-11 place-items-center rounded-xl bg-primary/10 text-primary"><CalendarDays className="h-5 w-5"/></span><div><p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">TEST {String(sequence(e)).padStart(2,"0")}</p><p className="font-extrabold text-foreground">{dateLabel(e)}</p></div></div>
            <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h3 className="font-display text-base font-extrabold text-foreground sm:text-lg">{title(e)}</h3><span className="rounded-full bg-primary/10 px-2.5 py-1 text-[10px] font-extrabold text-primary">{e.setLabel||("Set "+e.setNo)}</span></div><p className="mt-1 break-words text-xs leading-5 text-muted-foreground">{syllabus(e)}</p><div className="mt-2 flex flex-wrap gap-2"><span className="inline-flex items-center gap-1 rounded-full bg-secondary px-2.5 py-1 text-[10px] font-bold text-secondary-foreground"><Layers3 className="h-3 w-3"/> {format(e)}</span>{duration(e)>0&&<span className="inline-flex items-center gap-1 rounded-full bg-secondary px-2.5 py-1 text-[10px] font-bold text-secondary-foreground"><Clock3 className="h-3 w-3"/> {duration(e)} min</span>}{marks(e)&&<span className="inline-flex items-center gap-1 rounded-full bg-secondary px-2.5 py-1 text-[10px] font-bold text-secondary-foreground"><Target className="h-3 w-3"/> {marks(e)} marks</span>}</div></div>
            <div className="flex flex-col gap-3 border-t border-border/60 pt-3 sm:w-52 sm:items-stretch sm:border-0 sm:pt-0"><div className="flex flex-wrap gap-2"><span className="rounded-full bg-emerald-500/10 px-3 py-1 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">{stage===3?t("Model test","মডেল টেস্ট"):stage===2?t("MCQ test","MCQ পরীক্ষা"):t("Chapter test","অধ্যায় পরীক্ষা")}</span></div><div className="grid grid-cols-1 gap-2">{(documentsByEvent.get(e.id??"")??[]).some(doc=>doc.document_type==="question_paper")&&(documentsByEvent.get(e.id??"")??[]).filter(doc=>doc.document_type==="question_paper").map(doc=><a key={doc.id} href={doc.url} target="_blank" rel="noreferrer" className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-blue-500/30 bg-blue-500/10 px-3 py-2 text-xs font-extrabold text-blue-800 shadow-sm transition hover:bg-blue-500/15 dark:text-blue-200"><FileText className="h-4 w-4"/>মূল প্রশ্নপত্র PDF</a>)}{(documentsByEvent.get(e.id??"")??[]).some(doc=>doc.document_type==="printed_solution_sheet")?(documentsByEvent.get(e.id??"")??[]).filter(doc=>doc.document_type==="printed_solution_sheet").map(doc=><a key={doc.id} href={doc.url} target="_blank" rel="noreferrer" className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs font-extrabold text-emerald-800 shadow-sm transition hover:bg-emerald-500/15 dark:text-emerald-200"><FileText className="h-4 w-4"/>Printed Solve Sheet দেখো</a>):<p className="rounded-lg bg-muted/50 px-3 py-2 text-[11px] leading-4 text-muted-foreground">সমাধানপত্র প্রকাশ হলে এখানেই পাওয়া যাবে।</p>}</div>{remoteReady&&e.id?<Link to="/model-test-event/$eventId" params={{eventId:e.id}} search={{batch}} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-bold text-primary-foreground shadow-sm transition hover:bg-primary/90">{t("Open test","পরীক্ষা দেখো")}<ChevronRight className="h-4 w-4"/></Link>:<span className="text-[10px] text-muted-foreground">{t("Questions will be added","প্রশ্ন যুক্ত করা হবে")}</span>}</div>
          </div>
        </article>)}
      </div>
      <div className="mt-7 rounded-2xl border border-primary/15 bg-primary/[.035] p-4 text-sm text-muted-foreground"><div className="flex items-center gap-2 font-bold text-foreground"><CheckCircle2 className="h-4 w-4 text-primary"/>{t("Routine-first preparation","রুটিন অনুযায়ী প্রস্তুতি")}</div><p className="mt-1 leading-6">{t("The original schedule distinguishes girls' and boys' batch dates. Select your batch above to see the correct date. Some special days are excluded exactly as noted in the source routine.","মূল রুটিনে মেয়েদের ও ছেলেদের ব্যাচের তারিখ আলাদা। উপরে নিজের ব্যাচ নির্বাচন করলে সঠিক তারিখ দেখাবে।")}</p></div>
    </div>
  </div>;
}
