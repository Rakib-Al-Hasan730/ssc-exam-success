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
  return <div className="model-test-2027-page min-h-[80vh] bg-[radial-gradient(ellipse_at_top,_rgba(117,78,151,0.10),_transparent_42%),linear-gradient(180deg,#F5F1EA_0%,#EEF2F5_48%,#F7F3EC_100%)] px-3 py-5 sm:px-4 sm:py-9">
    <div className="mx-auto max-w-6xl">
      <section className="model-test-hero relative mb-5 overflow-hidden rounded-[1.75rem] border border-[#536A9B]/35 bg-[radial-gradient(ellipse_at_85%_12%,rgba(91,180,173,.42),transparent_34%),radial-gradient(ellipse_at_8%_100%,rgba(193,143,92,.28),transparent_40%),linear-gradient(125deg,#172A50_0%,#263C68_52%,#174E52_100%)] p-5 text-white shadow-[0_24px_60px_-24px_rgba(15,35,66,.55)] sm:p-8">
        <div className="pointer-events-none absolute -right-14 -top-16 h-64 w-64 rounded-full border border-[#8298B8]/20"/><div className="pointer-events-none absolute -right-4 top-10 h-44 w-44 rounded-full border border-white/10"/>
        <div className="relative">
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/12 px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-[.16em] !text-[#FFF4D9] shadow-sm backdrop-blur"><GraduationCap className="h-4 w-4"/> Routine-based preparation</div>
          <h1 className="font-display text-2xl font-extrabold tracking-tight !text-white drop-shadow-[0_2px_12px_rgba(0,0,0,.28)] sm:text-4xl">{t(UDVASH_PROGRAM.title,UDVASH_PROGRAM.titleBn)}</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 !text-[#E4EDF9] sm:text-base">{t("Follow the published routine, prepare by syllabus and practise every scheduled test in one place.","রুটিন অনুযায়ী প্রস্তুতি নাও, সিলেবাস দেখো এবং প্রতিটি নির্ধারিত পরীক্ষা এক জায়গায় অনুশীলন করো।")}</p>
          <div className="mt-6 grid grid-cols-3 gap-2 sm:max-w-xl sm:gap-3">
            {STAGE_META.map(s=><button key={s.stage} onClick={()=>{setStage(s.stage);setSubjectFilter("all");}} className={`rounded-2xl border p-3 text-left transition duration-200 ${stage===s.stage?"border-[#F5D79C] bg-gradient-to-br from-[#F8E8C8] to-[#E7C98F] !text-[#342746] shadow-[0_10px_28px_rgba(8,15,35,.28)] ring-2 ring-[#F5D79C]/25":"border-white/25 bg-[#FFFFFF]/10 !text-white shadow-[inset_0_1px_0_rgba(255,255,255,.12)] hover:bg-white/20"}`}><span className="block text-[10px] font-extrabold tracking-[.14em] opacity-90">STEP {s.stage}</span><span className="mt-1 block text-2xl font-extrabold tabular-nums">{s.count}</span><span className="block text-[10px] font-semibold leading-4 sm:text-xs">{lang==="bn"?s.titleBn:s.title}</span></button>)}
          </div>
        </div>
      </section>

      <section aria-label={t("Routine notices","রুটিনের নোটিশ")} className="mb-6 grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-[#D9B77C]/55 bg-gradient-to-br from-[#F5E6C9] to-[#EAD4AC] p-4 shadow-[0_10px_24px_-18px_rgba(112,76,32,.55)]"><p className="text-xs font-extrabold !text-[#2B2A35]">১৬ ডিসেম্বর</p><p className="mt-1 text-xs leading-5 !text-[#4B5362]">{t("Victory Day holiday; no test.","বিজয় দিবস উপলক্ষে পরীক্ষা বন্ধ।")}</p><p className="mt-1 text-[10px] font-semibold !text-[#5D5B61]">১৮ ডিসেম্বর · Service Feedback Seminar</p></div>
        <div className="rounded-2xl border border-[#7897BC]/55 bg-gradient-to-br from-[#DCE7F3] to-[#C4D5E8] p-4 shadow-[0_10px_24px_-18px_rgba(44,76,119,.5)]"><p className="text-xs font-extrabold !text-[#26354A]">২১ জানুয়ারি ২০২৭</p><p className="mt-1 text-xs leading-5 !text-[#536176]">{t("Student–guardian online seminar.","শিক্ষার্থী–অভিভাবক অনলাইন সেমিনার।")}</p></div>
        <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-3"><p className="text-xs font-extrabold text-foreground">২১ ফেব্রুয়ারি ২০২৭</p><p className="mt-1 text-xs leading-5 text-muted-foreground">{t("International Mother Language Day holiday; no test.","আন্তর্জাতিক মাতৃভাষা দিবস উপলক্ষে পরীক্ষা বন্ধ।")}</p></div>
      </section>
      <section className="mb-6" aria-label={t("Subject overview","বিষয়ভিত্তিক পরীক্ষার সংখ্যা")}>
        <div className="mb-3 flex items-end justify-between gap-3">
          <div><p className="text-[10px] font-extrabold uppercase tracking-[.18em] text-[#8A6547]">{t("SUBJECT OVERVIEW","বিষয়ভিত্তিক সারসংক্ষেপ")}</p><h2 className="mt-1 font-display text-lg font-extrabold text-[#263247] sm:text-xl">{t("All subjects","সব বিষয়")}</h2></div>
          <span className="rounded-full border border-[#C7A978]/50 bg-[#EAD9BC] px-3 py-1 text-[10px] font-extrabold text-[#654B32]">11 {t("subjects","বিষয়")}</span>
        </div>
        <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-3 sm:gap-3 lg:grid-cols-4">
          {[
            {name:"বাংলা ১ম পত্র",count:2,skin:"from-[#312E81] via-[#4F46E5] to-[#7C3AED]",ink:"#FFFFFF",line:"#C4B5FD"},
            {name:"বাংলা ২য় পত্র",count:2,skin:"from-[#7C2D12] via-[#C2410C] to-[#EA580C]",ink:"#FFFFFF",line:"#FDBA74"},
            {name:"ইংরেজি ২য় পত্র",count:2,skin:"from-[#0C4A6E] via-[#0369A1] to-[#0891B2]",ink:"#FFFFFF",line:"#7DD3FC"},
            {name:"গণিত",count:3,skin:"from-[#064E3B] via-[#047857] to-[#10B981]",ink:"#FFFFFF",line:"#6EE7B7"},
            {name:"পদার্থবিজ্ঞান",count:3,skin:"from-[#1E3A8A] via-[#1D4ED8] to-[#3B82F6]",ink:"#FFFFFF",line:"#93C5FD"},
            {name:"রসায়ন",count:3,skin:"from-[#78350F] via-[#B45309] to-[#D97706]",ink:"#FFFFFF",line:"#FCD34D"},
            {name:"জীববিজ্ঞান",count:3,skin:"from-[#14532D] via-[#15803D] to-[#22C55E]",ink:"#FFFFFF",line:"#86EFAC"},
            {name:"বাংলাদেশ ও বিশ্বপরিচয়",count:3,skin:"from-[#831843] via-[#BE185D] to-[#DB2777]",ink:"#FFFFFF",line:"#F9A8D4"},
            {name:"ধর্ম ও নৈতিক শিক্ষা",count:2,skin:"from-[#27272A] via-[#52525B] to-[#71717A]",ink:"#FFFFFF",line:"#D4D4D8"},
            {name:"উচ্চতর গণিত",count:3,skin:"from-[#4C1D95] via-[#7E22CE] to-[#A855F7]",ink:"#FFFFFF",line:"#D8B4FE"},
            {name:"তথ্য ও যোগাযোগ প্রযুক্তি",count:2,skin:"from-[#134E4A] via-[#0F766E] to-[#14B8A6]",ink:"#FFFFFF",line:"#99F6E4"},
          ].map(item=><article key={item.name} className="group relative min-h-[88px] overflow-hidden rounded-xl border border-white/60 bg-gradient-to-br p-2 shadow-[0_10px_24px_-18px_rgba(38,45,57,.55)] transition duration-200 hover:-translate-y-0.5 hover:shadow-[0_16px_28px_-18px_rgba(38,45,57,.55)] sm:min-h-[116px] sm:p-4">
            <div className={`absolute inset-0 bg-gradient-to-br ${item.skin}`}/>
            <div className="pointer-events-none absolute -right-5 -top-7 h-20 w-20 rounded-full border border-white/35"/>
            <div className="pointer-events-none absolute -right-1 -top-2 h-12 w-12 rounded-full border border-white/25"/>
            <div className="relative flex h-full flex-col justify-between gap-1.5">
              <h3 className="max-w-full text-[11px] font-extrabold leading-[1.15rem] sm:text-sm" style={{color:item.ink}}>{item.name}</h3>
              <div className="flex items-end justify-between gap-2">
                <span className="text-[8px] font-extrabold tracking-wide opacity-90" style={{color:item.ink}}>{t("SCHEDULED TESTS","নির্ধারিত পরীক্ষা")}</span>
                <span className="grid h-6 min-w-7 place-items-center rounded-lg border bg-[#F8FAFC] px-1.5 text-xs font-black tabular-nums shadow-sm sm:h-8 sm:min-w-8 sm:text-base" style={{color:item.ink,borderColor:item.line}}>{item.count}</span>
              </div>
            </div>
          </article>)}
        </div>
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
        {filtered.map(e=><article key={e.id??`${e.stage}-${e.sequence}`} className={`${card} model-test-event-card overflow-hidden rounded-2xl border border-[#C7D2DF]/80 bg-[linear-gradient(125deg,#FFF9EF_0%,#F2E8D9_52%,#E6EEF0_100%)] p-0 shadow-[0_12px_30px_-22px_rgba(34,48,68,.5)] transition duration-200 hover:-translate-y-0.5 hover:shadow-[0_18px_34px_-20px_rgba(34,48,68,.45)]`}>
          <div className="model-test-event-inner flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:p-5">
            <div className="flex shrink-0 items-center gap-3 sm:w-44"><span className="grid h-11 w-11 place-items-center rounded-xl bg-gradient-to-br from-[#385B86] to-[#243B5B] text-white shadow-md"><CalendarDays className="h-5 w-5"/></span><div><p className="text-[10px] font-extrabold uppercase tracking-wider !text-[#68758A]">TEST {String(sequence(e)).padStart(2,"0")}</p><p className="font-extrabold text-foreground">{dateLabel(e)}</p></div></div>
            <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h3 className="font-display text-base font-extrabold !text-[#26354A] sm:text-lg">{title(e)}</h3><span className="rounded-full border border-[#C5A66F]/45 bg-[#E9D7B8] px-2.5 py-1 text-[10px] font-extrabold !text-[#654B28]">{e.setLabel||("Set "+e.setNo)}</span></div><details className="model-test-syllabus mt-1"><summary className="cursor-pointer text-[11px] font-bold text-[#315B7D]">{t("View syllabus and topics","সিলেবাস ও বিষয়বস্তু দেখুন")}</summary><p className="mt-1 break-words text-xs leading-5 text-[#52657A]">{syllabus(e)}</p></details><div className="model-test-meta mt-3 flex flex-wrap items-center gap-2"><span className="model-test-format-chip inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-[11px] font-bold"><Layers3 className="h-3.5 w-3.5 shrink-0"/> <span>{format(e)}</span></span>{duration(e)>0&&<span className="model-test-detail-chip inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-[11px] font-extrabold"><Clock3 className="h-3.5 w-3.5"/> {duration(e)} min</span>}{marks(e)&&<span className="model-test-detail-chip model-test-marks-chip inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-[11px] font-extrabold"><Target className="h-3.5 w-3.5"/> {marks(e)} marks</span>}</div></div>
            <div className="flex flex-col gap-3 border-t border-border/60 pt-3 sm:w-52 sm:items-stretch sm:border-0 sm:pt-0"><div className="flex flex-wrap gap-2"><span className="rounded-full border border-[#6D9B8C]/35 bg-[#D5E8DD] px-3 py-1 text-[10px] font-extrabold !text-[#245C4B]">{stage===3?t("Model test","মডেল টেস্ট"):stage===2?t("MCQ test","MCQ পরীক্ষা"):t("Chapter test","অধ্যায় পরীক্ষা")}</span></div><div className="grid grid-cols-1 gap-2">{(documentsByEvent.get(e.id??"")??[]).some(doc=>doc.document_type==="question_paper")&&(documentsByEvent.get(e.id??"")??[]).filter(doc=>doc.document_type==="question_paper").map(doc=><a key={doc.id} href={doc.url} target="_blank" rel="noreferrer" className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-blue-500/30 bg-blue-500/10 px-3 py-2 text-xs font-extrabold text-blue-800 shadow-sm transition hover:bg-blue-500/15 dark:text-blue-200"><FileText className="h-4 w-4"/>মূল প্রশ্নপত্র PDF</a>)}{(documentsByEvent.get(e.id??"")??[]).some(doc=>doc.document_type==="printed_solution_sheet")?(documentsByEvent.get(e.id??"")??[]).filter(doc=>doc.document_type==="printed_solution_sheet").map(doc=><a key={doc.id} href={doc.url} target="_blank" rel="noreferrer" className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs font-extrabold text-emerald-800 shadow-sm transition hover:bg-emerald-500/15 dark:text-emerald-200"><FileText className="h-4 w-4"/>Printed Solve Sheet দেখো</a>):<p className="model-test-solution-note rounded-lg px-3 py-2 text-[11px] leading-4">সমাধানপত্র প্রকাশ হলে এখানেই পাওয়া যাবে।</p>}</div>{remoteReady&&e.id?<Link to="/model-test-event/$eventId" params={{eventId:e.id}} search={{batch}} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-bold text-primary-foreground shadow-sm transition hover:bg-primary/90">{t("Open test","পরীক্ষা দেখো")}<ChevronRight className="h-4 w-4"/></Link>:<span className="text-[10px] text-muted-foreground">{t("Questions will be added","প্রশ্ন যুক্ত করা হবে")}</span>}</div>
          </div>
        </article>)}
      </div>
      <div className="mt-7 rounded-2xl border border-[#A6B9C3] bg-gradient-to-r from-[#DCE8E8] via-[#E9E4D8] to-[#E8DCCB] p-4 text-sm !text-[#465668] shadow-sm"><div className="flex items-center gap-2 font-extrabold !text-[#26384A]"><CheckCircle2 className="h-4 w-4 text-primary"/>{t("Routine-first preparation","রুটিন অনুযায়ী প্রস্তুতি")}</div><p className="mt-1 leading-6">{t("The original schedule distinguishes girls' and boys' batch dates. Select your batch above to see the correct date. Some special days are excluded exactly as noted in the source routine.","মূল রুটিনে মেয়েদের ও ছেলেদের ব্যাচের তারিখ আলাদা। উপরে নিজের ব্যাচ নির্বাচন করলে সঠিক তারিখ দেখাবে।")}</p></div>
    </div>
  </div>;
}
