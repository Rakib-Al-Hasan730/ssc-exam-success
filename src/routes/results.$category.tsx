import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { ArrowLeft, ArrowRight, BookOpen, CalendarDays, GraduationCap, Radio, Trophy, TrendingUp, Search, SlidersHorizontal, Lightbulb, Target } from "lucide-react";
import { RequireAuth, useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { subjectName } from "@/lib/data";
import { useLang } from "@/lib/i18n";
import { meta } from "@/components/site-shell";

export const Route = createFileRoute("/results/$category")({
  head: () => meta("Detailed Performance Report", "Category-wise exam history and performance analysis."),
  component: () => <RequireAuth><CategoryReport /></RequireAuth>,
});

type Category = "model" | "practice" | "live" | "overall";
type Row = { id:string; kind:"model"|"practice"|"live"; title:string; subject:string; date:string; score:number|null; total:number; status:"graded"|"pending"; href:string; stage?:number };
type RoutineAttempt = { id:string; routine_event_id:string; status:string; total_score:number|null; submitted_at:string|null; created_at:string };
type RoutineEvent = { id:string; subject:string|null; subject_bn:string|null; total_marks:number|null; stage:number|null; sequence_no:number|null; set_no:number|null; set_label:string|null };
type LiveExam = { id:string; title:string|null; subject:string|null; routine_event_id:string|null; show_result:boolean|null };
type RoutineQueryResult = { data:unknown[]|null; error:{message:string}|null };
type RoutineQuery = PromiseLike<RoutineQueryResult> & { eq:(column:string,value:unknown)=>RoutineQuery; in:(column:string,values:unknown[])=>RoutineQuery; order:(column:string,options:{ascending:boolean})=>RoutineQuery };
type RoutineTable = { select:(columns:string)=>RoutineQuery };

const config: Record<Category,{title:string;bn:string;description:string;icon:typeof Trophy;theme:string}> = {
  model:{title:"Model Test Analysis",bn:"মডেল টেস্ট বিশ্লেষণ",description:"Stage-wise routine tests, published scores and detailed reports.",icon:GraduationCap,theme:"from-[#312e81] via-[#4338ca] to-[#6d28d9]"},
  practice:{title:"Practice Exam Analysis",bn:"প্র্যাকটিস পরীক্ষা বিশ্লেষণ",description:"Subject and chapter practice history, accuracy and score trends.",icon:BookOpen,theme:"from-[#0c4a6e] via-[#0369a1] to-[#0891b2]"},
  live:{title:"Live Exam Analysis",bn:"লাইভ পরীক্ষা বিশ্লেষণ",description:"Published live exam scores, pending evaluations and result reports.",icon:Radio,theme:"from-[#064e3b] via-[#047857] to-[#0f766e]"},
  overall:{title:"Overall Performance",bn:"সামগ্রিক পারফরম্যান্স",description:"Your combined exam record, average score, strengths and areas to improve.",icon:Trophy,theme:"from-[#78350f] via-[#b45309] to-[#c2410c]"},
};

function CategoryReport(){
  const {category:rawCategory}=Route.useParams();
  const category=(["model","practice","live","overall"].includes(rawCategory)?rawCategory:"overall") as Category;
  const {user}=useAuth();
  const {t,lang}=useLang();
  const [stageFilter,setStageFilter]=useState<"all"|"1"|"2"|"3">("all");
  const [period,setPeriod]=useState<"all"|"30"|"90">("all");
  const [searchText,setSearchText]=useState("");
  const [subjectFilter,setSubjectFilter]=useState("all");
  const [sortOrder,setSortOrder]=useState<"newest"|"oldest"|"highest"|"lowest">("newest");
  const {data:rows=[],isLoading,error}=useQuery({
    queryKey:["student-category-report",user?.id],
    enabled:!!user?.id,
    queryFn:async()=>{
      const db=supabase as unknown as { from:(table:string)=>RoutineTable };
      const [practiceQ,liveQ,routineQ]=await Promise.all([
        supabase.from("exam_attempts").select("id,subject,correct,total,created_at,attempt_type").eq("user_id",user!.id).order("created_at",{ascending:false}),
        supabase.from("live_exam_attempts").select("id,exam_id,score,total,submitted_at,started_at").eq("user_id",user!.id).not("submitted_at","is",null).order("started_at",{ascending:false}),
        db.from("routine_exam_attempts").select("id,routine_event_id,status,total_score,submitted_at,created_at").eq("user_id",user!.id).in("status",["submitted","graded"]).order("created_at",{ascending:false}),
      ]);
      if(practiceQ.error)throw practiceQ.error;if(liveQ.error)throw liveQ.error;if(routineQ.error)throw routineQ.error;
      const routines=(routineQ.data??[]) as RoutineAttempt[];
      const eventIds=[...new Set(routines.map(x=>x.routine_event_id))];
      const examIds=[...new Set((liveQ.data??[]).map(x=>x.exam_id))];
      const [eventsQ,examsQ]=await Promise.all([
        eventIds.length?db.from("routine_events").select("id,subject,subject_bn,total_marks,stage,sequence_no,set_no,set_label").in("id",eventIds):Promise.resolve({data:[],error:null}),
        examIds.length?db.from("live_exams").select("id,title,subject,routine_event_id,show_result").in("id",examIds):Promise.resolve({data:[],error:null}),
      ]);
      if(eventsQ.error)throw eventsQ.error;if(examsQ.error)throw examsQ.error;
      const eventRows=(eventsQ.data??[]) as RoutineEvent[];
      const examRows=(examsQ.data??[]) as LiveExam[];
      const eventMap=new Map<string,RoutineEvent>(eventRows.map(x=>[x.id,x]));
      const examMap=new Map<string,LiveExam>(examRows.map(x=>[x.id,x]));
      const modelRows:Row[]=routines.map(a=>{
        const e=eventMap.get(a.routine_event_id);const total=Number(e?.total_marks??0);
        const graded=a.status==="graded"&&a.total_score!==null&&total>0;
        return {id:a.id,kind:"model" as const,stage:Number(e?.stage??0),title:(e?.subject_bn||e?.subject||"Model Test")+" · Step "+(e?.stage??"—")+" · Test "+(e?.sequence_no??"—")+(e?.set_label?" · "+e.set_label:e?.set_no?" · Set "+e.set_no:""),subject:e?.subject??"",date:a.submitted_at??a.created_at,score:graded?Number(a.total_score):null,total,status:graded?"graded":"pending",href:"/model-test-result/"+a.id};
      });
      const practiceRows:Row[]=(practiceQ.data??[]).map(a=>({id:a.id,kind:"practice" as const,title:a.attempt_type?String(a.attempt_type):"Practice Exam",subject:a.subject??"",date:a.created_at,score:Number(a.correct??0),total:Number(a.total??0),status:"graded",href:"/result?id="+a.id}));
      const liveRows:Row[]=(liveQ.data??[]).map(a=>{
        const e=examMap.get(a.exam_id);const graded=e?.show_result===true&&a.score!==null&&Number(a.total??0)>0;
        return {id:a.id,kind:"live" as const,title:e?.title??"Live Exam",subject:e?.subject??"",date:a.submitted_at??a.started_at,score:graded?Number(a.score):null,total:Number(a.total??0),status:graded?("graded" as const):("pending" as const),href:"/result?id="+a.id+"&live=true"};
      }).filter(row=>{const source=(liveQ.data??[]).find(a=>a.id===row.id);const exam=source?examMap.get(source.exam_id):undefined;return !exam?.routine_event_id||!eventIds.includes(exam.routine_event_id);});
      return [...modelRows,...practiceRows,...liveRows].sort((a,b)=>new Date(b.date).getTime()-new Date(a.date).getTime());
    },
  });
  const cutoff=period==="all"?0:Date.now()-Number(period)*86400000;
  const visible=rows.filter(row=>(category==="overall"||row.kind===category)&&(category!=="model"||stageFilter==="all"||row.stage===Number(stageFilter))&&(!cutoff||new Date(row.date).getTime()>=cutoff)&&(!searchText.trim()||(row.title+" "+subjectName(row.subject,lang)).toLowerCase().includes(searchText.trim().toLowerCase()))&&(subjectFilter==="all"||row.subject===subjectFilter)).sort((a,b)=>sortOrder==="oldest"?new Date(a.date).getTime()-new Date(b.date).getTime():sortOrder==="highest"?(b.score===null?-1:b.score/b.total)-(a.score===null?-1:a.score/a.total):sortOrder==="lowest"?(a.score===null?2:a.score/a.total)-(b.score===null?2:b.score/b.total):new Date(b.date).getTime()-new Date(a.date).getTime());
  const graded=visible.filter(row=>row.status==="graded"&&row.score!==null&&row.total>0);
  const average=graded.length?Math.round(graded.reduce((s,r)=>s+r.score!/r.total*100,0)/graded.length):null;
  const best=graded.length?Math.max(...graded.map(r=>Math.round(r.score!/r.total*100))):null;
  const pending=visible.filter(r=>r.status==="pending").length;
  const number=(n:number)=>new Intl.NumberFormat(lang==="bn"?"bn-BD":"en-US").format(n);
  const fmt=(d:string)=>new Date(d).toLocaleDateString(lang==="bn"?"bn-BD":"en-US",{day:"numeric",month:"short",year:"numeric"});
  const metaInfo=config[category];const Icon=metaInfo.icon;
  const subjects=new Map<string,{sum:number;count:number}>();
  graded.forEach(row=>{const v=subjects.get(row.subject)||{sum:0,count:0};v.sum+=row.score!/row.total*100;v.count++;subjects.set(row.subject,v);});
  const subjectStats=[...subjects.entries()].map(([subject,v])=>({subject,average:Math.round(v.sum/v.count),count:v.count})).sort((a,b)=>b.average-a.average);
  const weakest=subjectStats.length?subjectStats[subjectStats.length-1]:null;
  const strongest=subjectStats[0]??null;
  const scoreBands=[{label:t("80–100% · Excellent","৮০–১০০% · চমৎকার"),count:graded.filter(r=>r.score!/r.total>=.8).length,color:"from-emerald-500 to-teal-400"},{label:t("60–79% · On track","৬০–৭৯% · ভালো"),count:graded.filter(r=>r.score!/r.total>=.6&&r.score!/r.total<.8).length,color:"from-sky-500 to-cyan-400"},{label:t("Below 60% · Focus","৬০%-এর নিচে · উন্নতি দরকার"),count:graded.filter(r=>r.score!/r.total<.6).length,color:"from-amber-500 to-orange-400"}];
  const advice=graded.length===0?t("Complete and submit an exam to unlock your personal improvement plan.","ব্যক্তিগত উন্নতির পরামর্শ পেতে একটি পরীক্ষা সম্পন্ন ও জমা দাও।"):weakest&&weakest.average<70?t("Give extra revision time to "+subjectName(weakest.subject,lang)+". Review mistakes and retry a short practice set.","আরও সময় দাও "+subjectName(weakest.subject,lang)+" বিষয়ে। ভুলগুলো রিভিউ করে ছোট একটি প্র্যাকটিস সেট আবার দাও।"):average!==null&&average>=80?t("Keep your consistency. Try timed mixed questions to maintain accuracy under exam pressure.","ধারাবাহিকতা বজায় রাখো। পরীক্ষার চাপেও নির্ভুলতা ধরে রাখতে সময় বেঁধে মিশ্র প্রশ্ন অনুশীলন করো।"):t("Review incorrect answers after each attempt and focus on the topics where your score drops.","প্রতিটি পরীক্ষার পর ভুল উত্তরগুলো রিভিউ করো এবং যেসব বিষয়ে নম্বর কমছে সেগুলোতে মনোযোগ দাও।");
  const uniqueSubjects=[...new Set(rows.map(r=>r.subject).filter(Boolean))].sort();
  return <main className="results-report-page min-h-[85vh] overflow-x-hidden bg-[radial-gradient(ellipse_at_top_left,rgba(99,102,241,.07),transparent_38%),var(--surface-muted)] px-3 py-4 sm:px-5 sm:py-6">
    <div className="mx-auto max-w-6xl space-y-3.5 sm:space-y-5">
      <Link to="/results" className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-2 text-xs font-bold text-foreground shadow-sm transition hover:bg-muted sm:text-sm"><ArrowLeft className="h-4 w-4"/>{t("Back to Results","ফলাফলে ফিরে যাও")}</Link>
      <section className={"report-hero relative overflow-hidden rounded-2xl border border-white/15 bg-gradient-to-br "+metaInfo.theme+" p-3 text-white shadow-[0_14px_34px_-22px_rgba(15,23,42,.7)] sm:rounded-2xl sm:p-4"}>
        <div className="pointer-events-none absolute -right-8 -top-10 h-32 w-32 rounded-full border border-white/20"/><div className="pointer-events-none absolute -bottom-20 left-1/3 h-36 w-36 rounded-full bg-white/10 blur-3xl"/><div className="relative flex items-center justify-between gap-3">
          <div className="min-w-0"><span className="inline-flex items-center rounded-full border border-white/30 bg-slate-950/20 px-2 py-1 text-[9px] font-extrabold tracking-wider text-white sm:text-[10px]">RAKIB’S EDUCATION · REPORT</span><h1 className="mt-1 font-display text-base font-extrabold leading-tight tracking-tight text-white sm:text-xl">{t(metaInfo.title,metaInfo.bn)}</h1><p className="mt-1 max-w-2xl text-[10px] font-medium leading-4 text-white/90 sm:text-xs sm:leading-5">{t(metaInfo.description,category==="model"?"ধাপভিত্তিক মডেল টেস্ট, প্রকাশিত নম্বর ও বিস্তারিত রিপোর্ট।":category==="practice"?"বিষয় ও অধ্যায়ভিত্তিক অনুশীলন, নির্ভুলতা ও অগ্রগতি।":category==="live"?"লাইভ পরীক্ষার ফলাফল, মূল্যায়ন বাকি ও বিস্তারিত রিপোর্ট।":"সব পরীক্ষার ফল, গড় নম্বর, শক্তি ও উন্নতির ক্ষেত্র।")}</p></div>
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-white/30 bg-white/15 text-white shadow-sm backdrop-blur sm:h-10 sm:w-10"><Icon className="h-5 w-5 sm:h-6 sm:w-6"/></span>
        </div>
        <div className="report-stats relative mt-2.5 grid grid-cols-4 gap-1.5 sm:mt-3 sm:gap-2">
          {[{label:t("Exam records","মোট পরীক্ষা"),value:visible.length},{label:t("Graded","মূল্যায়িত"),value:graded.length},{label:t("Average","গড়"),value:average===null?"—":average+"%"},{label:t("Best score","সর্বোচ্চ"),value:best===null?"—":best+"%"}].map(s=><div key={s.label} className="report-stat rounded-lg border border-white/25 bg-slate-950/15 px-2 py-1.5 shadow-sm backdrop-blur sm:rounded-xl sm:px-3 sm:py-2"><p className="report-stat-label truncate text-[9px] font-semibold text-white/80 sm:text-[11px]">{s.label}</p><p className="report-stat-value mt-0.5 font-display text-base font-extrabold leading-none text-white sm:mt-1 sm:text-xl">{typeof s.value==="number"?number(s.value):s.value}</p></div>)}
        </div>
      </section>
      <nav aria-label={t("Result categories","ফলাফল বিভাগ")} className="flex gap-2 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">{([{id:"model",label:t("Model Test","মডেল টেস্ট"),icon:GraduationCap},{id:"practice",label:t("Practice","প্র্যাকটিস"),icon:BookOpen},{id:"live",label:t("Live Exam","লাইভ পরীক্ষা"),icon:Radio},{id:"overall",label:t("Overall","সামগ্রিক"),icon:Trophy}] as const).map(item=>{const TabIcon=item.icon;return <Link key={item.id} to="/results/$category" params={{category:item.id}} aria-current={category===item.id?"page":undefined} className={"report-category-tab inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-xl border px-3 text-xs font-extrabold transition "+(category===item.id?"border-indigo-700 bg-gradient-to-r from-indigo-700 via-violet-700 to-fuchsia-700 text-white shadow-md shadow-indigo-900/20":"border-slate-200 bg-gradient-to-b from-white to-slate-100 text-slate-700 shadow-sm hover:border-indigo-300 hover:from-indigo-50 hover:to-violet-50 dark:border-slate-700 dark:from-slate-800 dark:to-slate-900 dark:text-slate-100")}><TabIcon className="h-3.5 w-3.5"/>{item.label}</Link>})}</nav>
      {category==="model" && <section className="report-step-panel rounded-2xl border border-violet-200 bg-gradient-to-br from-[#ede9fe] via-[#f5f3ff] to-[#fce7f3] p-3 shadow-[0_10px_28px_-20px_rgba(109,40,217,.45)] dark:border-violet-800 dark:from-violet-950/70 dark:via-indigo-950/55 dark:to-fuchsia-950/50"><div className="mb-3 flex flex-wrap items-center justify-between gap-2"><div><h2 className="text-sm font-extrabold text-violet-950 dark:text-violet-100">{t("Choose Model Test Step","মডেল টেস্টের স্টেপ বেছে নাও")}</h2><p className="mt-1 text-xs text-violet-800/70 dark:text-violet-200/70">{t("Filter your submitted routine tests by stage.","স্টেপ অনুযায়ী জমা দেওয়া পরীক্ষাগুলো দেখো।")}</p></div><span className="rounded-full border border-violet-200 bg-white/90 px-3 py-1 text-[11px] font-extrabold text-violet-900 shadow-sm dark:border-violet-700 dark:bg-violet-900/80 dark:text-violet-100">{number(visible.length)} {t("shown","টি দেখানো হচ্ছে")}</span></div><div className="grid grid-cols-4 gap-2">{([{value:"all",label:t("All","সব")},{value:"1",label:"Step 1"},{value:"2",label:"Step 2"},{value:"3",label:"Step 3"}] as const).map(item=><button key={item.value} type="button" aria-pressed={stageFilter===item.value} onClick={()=>setStageFilter(item.value)} className={"min-h-10 rounded-xl border px-2 text-xs font-extrabold transition "+(stageFilter===item.value?"border-violet-700 bg-gradient-to-r from-violet-700 to-fuchsia-600 text-white shadow-md":"border-violet-200 bg-white/90 text-violet-900 shadow-sm hover:border-violet-400 hover:bg-white dark:border-violet-700 dark:bg-slate-900 dark:text-violet-100")}>{item.label}</button>)}</div></section>}
      <section className="grid gap-3 lg:grid-cols-[.85fr_1.15fr]">
        <article className="report-insights-card rounded-2xl border border-indigo-200/80 bg-gradient-to-br from-[#312e81] via-[#4338ca] to-[#6366f1] p-3.5 text-white shadow-[0_14px_30px_-20px_rgba(49,46,129,.65)] sm:p-4"><div className="flex items-center gap-2"><TrendingUp className="h-4 w-4 text-cyan-200"/><h2 className="font-display font-extrabold text-white">{t("Performance insights","পারফরম্যান্স বিশ্লেষণ")}</h2></div><p className="mt-3 text-sm text-indigo-100">{t("Pending evaluations","মূল্যায়ন বাকি")}: <strong className="text-amber-200">{number(pending)}</strong></p><p className="mt-2 text-sm text-indigo-100">{t("Completed graded attempts","সম্পন্ন মূল্যায়িত পরীক্ষা")}: <strong className="text-white">{number(graded.length)}</strong></p><Link to="/leaderboard" className="mt-4 inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/15 px-4 py-2.5 text-xs font-extrabold text-white shadow-sm backdrop-blur hover:bg-white/25"><Trophy className="h-4 w-4"/>{t("View central merit","কেন্দ্রীয় মেধাতালিকা")}</Link></article>
        <article className="report-subject-card rounded-2xl border border-cyan-200/80 bg-gradient-to-br from-[#ecfeff] via-[#eff6ff] to-[#eef2ff] p-3.5 shadow-[0_10px_28px_-22px_rgba(8,145,178,.5)] dark:border-cyan-900/70 dark:from-cyan-950/45 dark:via-blue-950/35 dark:to-indigo-950/45 sm:p-4"><h2 className="font-display font-extrabold text-slate-900 dark:text-cyan-100">{t("Subject-wise performance","বিষয়ভিত্তিক পারফরম্যান্স")}</h2><div className="mt-4 space-y-3">{subjectStats.length?subjectStats.slice(0,8).map(s=><div key={s.subject}><div className="mb-1 flex justify-between gap-2 text-xs"><span className="font-bold text-foreground">{subjectName(s.subject,lang)}</span><span className="font-extrabold text-indigo-800 dark:text-cyan-200">{number(s.average)}% · {number(s.count)} {t("exams","টি")}</span></div><div className="h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-gradient-to-r from-violet-500 via-sky-500 to-teal-400" style={{width:s.average+"%"}}/></div></div>):<p className="text-sm text-slate-700 dark:text-slate-300">{t("Subject analysis will appear after graded results are available.","ফলাফল মূল্যায়িত হলে বিষয়ভিত্তিক বিশ্লেষণ দেখা যাবে।")}</p>}</div></article>
      </section>
      <section className="grid gap-3 md:grid-cols-2">
        <article className="rounded-2xl border border-violet-200/70 bg-gradient-to-br from-[#f5f3ff] via-[#eef2ff] to-[#ecfeff] p-3.5 shadow-[0_12px_35px_-24px_rgba(79,70,229,.45)] dark:border-violet-900/50 dark:from-violet-950/35 dark:via-indigo-950/30 dark:to-cyan-950/20 sm:p-5">
          <div className="flex items-center gap-2"><Target className="h-4 w-4 text-violet-600 dark:text-violet-300"/><h2 className="text-sm font-extrabold text-slate-900 dark:text-white">{t("Score distribution","স্কোরের অবস্থা")}</h2></div>
          <div className="mt-4 space-y-3">{scoreBands.map(b=><div key={b.label}><div className="mb-1.5 flex items-center justify-between gap-2 text-xs"><span className="font-semibold text-slate-700 dark:text-slate-200">{b.label}</span><strong className="text-slate-900 dark:text-white">{number(b.count)}</strong></div><div className="h-2.5 overflow-hidden rounded-full bg-white/80 dark:bg-white/10"><div className={"h-full rounded-full bg-gradient-to-r "+b.color} style={{width:(graded.length?b.count/graded.length*100:0)+"%"}}/></div></div>)}</div>
          <p className="mt-3 text-[11px] text-slate-600 dark:text-slate-300">{t("Based only on graded attempts in the selected category and filters.","নির্বাচিত বিভাগ ও ফিল্টারের মূল্যায়িত পরীক্ষার ভিত্তিতে।")}</p>
        </article>
        <article className="rounded-2xl border border-amber-200/80 bg-gradient-to-br from-[#fffbeb] via-[#fff7ed] to-[#fdf2f8] p-3.5 shadow-[0_12px_35px_-24px_rgba(217,119,6,.4)] dark:border-amber-900/50 dark:from-amber-950/30 dark:via-orange-950/25 dark:to-rose-950/20 sm:p-5">
          <div className="flex items-center gap-2"><Lightbulb className="h-4 w-4 text-amber-600 dark:text-amber-300"/><h2 className="text-sm font-extrabold text-slate-900 dark:text-white">{t("Your improvement plan","উন্নতির পরামর্শ")}</h2></div>
          <p className="mt-3 text-sm leading-6 text-slate-700 dark:text-slate-200">{advice}</p>
          <div className="mt-4 flex flex-wrap gap-2">{strongest&&<span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-[11px] font-bold text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200">{t("Strongest","সবচেয়ে ভালো")}: {subjectName(strongest.subject,lang)} · {number(strongest.average)}%</span>}{weakest&&<span className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 text-[11px] font-bold text-amber-800 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">{t("Focus area","ফোকাস")}: {subjectName(weakest.subject,lang)} · {number(weakest.average)}%</span>}</div>
        </article>
      </section>
      <section className="rounded-2xl border border-sky-200/80 bg-gradient-to-br from-[#e0f2fe] via-[#eff6ff] to-[#e0e7ff] p-3.5 shadow-[0_10px_28px_-22px_rgba(37,99,235,.45)] dark:border-sky-900/70 dark:from-slate-900 dark:via-blue-950/60 dark:to-indigo-950/60 sm:p-5">
        <div className="mb-3 flex items-center gap-2"><SlidersHorizontal className="h-4 w-4 text-indigo-700 dark:text-sky-300"/><h2 className="text-sm font-extrabold text-foreground">{t("Find and organise your results","ফলাফল খুঁজুন ও সাজান")}</h2></div>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          <label className="relative"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"/><input value={searchText} onChange={e=>setSearchText(e.target.value)} placeholder={t("Search exam or subject","পরীক্ষা বা বিষয় খুঁজুন")} className="h-11 w-full rounded-xl border border-border bg-background pl-9 pr-3 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/10"/></label>
          <select value={period} onChange={e=>setPeriod(e.target.value as "all"|"30"|"90")} className="h-11 rounded-xl border border-border bg-background px-3 text-sm font-semibold text-foreground outline-none focus:border-primary"><option value="all">{t("All time","সব সময়")}</option><option value="30">{t("Last 30 days","শেষ ৩০ দিন")}</option><option value="90">{t("Last 90 days","শেষ ৯০ দিন")}</option></select>
          <select value={subjectFilter} onChange={e=>setSubjectFilter(e.target.value)} className="h-11 rounded-xl border border-border bg-background px-3 text-sm font-semibold text-foreground outline-none focus:border-primary"><option value="all">{t("All subjects","সব বিষয়")}</option>{uniqueSubjects.map(s=><option key={s} value={s}>{subjectName(s,lang)}</option>)}</select>
          <select value={sortOrder} onChange={e=>setSortOrder(e.target.value as "newest"|"oldest"|"highest"|"lowest")} className="h-11 rounded-xl border border-border bg-background px-3 text-sm font-semibold text-foreground outline-none focus:border-primary"><option value="newest">{t("Newest first","নতুন আগে")}</option><option value="oldest">{t("Oldest first","পুরোনো আগে")}</option><option value="highest">{t("Highest score","সর্বোচ্চ স্কোর")}</option><option value="lowest">{t("Lowest score","সর্বনিম্ন স্কোর")}</option></select>
        </div>
        <div className="mt-3 flex items-center justify-between gap-3 text-xs text-muted-foreground"><span>{t("Showing","দেখানো হচ্ছে")} <strong className="text-foreground">{number(visible.length)}</strong> / {number(rows.filter(r=>category==="overall"||r.kind===category).length)} {t("records","টি রেকর্ড")}</span><button type="button" onClick={()=>{setSearchText("");setPeriod("all");setSubjectFilter("all");setSortOrder("newest");setStageFilter("all");}} className="font-bold text-primary hover:underline">{t("Reset filters","ফিল্টার রিসেট")}</button></div>
      </section>
      <section className="overflow-hidden rounded-2xl border border-indigo-200/80 bg-gradient-to-br from-white via-indigo-50/60 to-sky-50/70 shadow-[0_12px_32px_-24px_rgba(49,46,129,.45)] dark:border-slate-700 dark:from-slate-900 dark:via-indigo-950/30 dark:to-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-indigo-200/70 bg-gradient-to-r from-indigo-100/90 via-violet-100/70 to-sky-100/80 p-3.5 dark:border-slate-700 dark:from-indigo-950/70 dark:via-violet-950/50 dark:to-slate-900 sm:p-5"><div><h2 className="font-display font-extrabold">{t("Exam history and detailed reports","পরীক্ষার ইতিহাস ও বিস্তারিত রিপোর্ট")}</h2><p className="mt-1 text-xs text-muted-foreground">{t("Open any record to view its full mark breakdown.","প্রতিটি পরীক্ষার পূর্ণ নম্বর বিভাজন দেখতে রেকর্ড খুলুন।")}</p></div><span className="rounded-full border border-indigo-200 bg-white/90 px-3 py-1.5 text-xs font-extrabold text-indigo-800 dark:border-indigo-800 dark:bg-indigo-950 dark:text-indigo-200">{number(visible.length)} {t("records","টি রেকর্ড")}</span></div>
        {isLoading?<div className="space-y-3 p-5"><div className="h-14 animate-pulse rounded-xl bg-muted"/><div className="h-14 animate-pulse rounded-xl bg-muted"/></div>:error?<p role="alert" className="p-5 text-sm text-destructive">{error.message}</p>:visible.length?<div className="divide-y divide-border/70">{visible.map(row=>{const pct=row.score!==null&&row.total>0?Math.round(row.score/row.total*100):null;return <article key={row.kind+"-"+row.id} className="flex flex-wrap items-center gap-3 bg-white/65 p-4 transition hover:bg-indigo-50/80 dark:bg-slate-900/50 dark:hover:bg-indigo-950/35"><span className={"grid h-10 w-10 shrink-0 place-items-center rounded-xl "+(row.kind==="model"?"bg-violet-100 text-violet-700":row.kind==="live"?"bg-teal-100 text-teal-700":"bg-sky-100 text-sky-700")}>{row.kind==="model"?<GraduationCap className="h-5 w-5"/>:row.kind==="live"?<Radio className="h-5 w-5"/>:<BookOpen className="h-5 w-5"/>}</span><div className="min-w-0 flex-1"><p className="truncate text-sm font-extrabold text-foreground">{row.title}</p><p className="mt-1 text-xs text-muted-foreground">{subjectName(row.subject,lang)} · {fmt(row.date)}</p></div><div className="text-right">{pct===null?<span className="rounded-full bg-amber-100 px-2.5 py-1 text-[11px] font-bold text-amber-800">{t("Evaluation pending","মূল্যায়ন বাকি")}</span>:<><p className="font-display text-lg font-extrabold text-primary">{number(pct)}%</p><p className="text-[11px] text-muted-foreground">{number(row.score!)} / {number(row.total)}</p></>}</div>{row.status==="pending"&&row.kind==="live"?<span className="text-xs text-muted-foreground">{t("Awaiting publication","প্রকাশের অপেক্ষায়")}</span>:row.kind==="model"?<Link to="/model-test-result/$attemptId" params={{attemptId:row.id}} className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-border text-primary transition hover:bg-primary/5" aria-label={t("Open report","রিপোর্ট খুলুন")}><ArrowRight className="h-4 w-4"/></Link>:<Link to="/result" search={{id:row.id,live:row.kind==="live",timed:false}} className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-border text-primary transition hover:bg-primary/5" aria-label={t("Open report","রিপোর্ট খুলুন")}><ArrowRight className="h-4 w-4"/></Link>}</article>})}</div>:<div className="p-7 text-center sm:p-10"><CalendarDays className="mx-auto h-8 w-8 text-muted-foreground/50"/><p className="mt-3 text-sm font-bold text-foreground">{t("No results match these filters.","এই ফিল্টারে কোনো ফলাফল পাওয়া যায়নি।")}</p><p className="mt-1 text-xs text-muted-foreground">{t("Submitted and graded attempts will appear here.","পরীক্ষা জমা ও মূল্যায়িত হলে এখানে দেখা যাবে।")}</p></div>}
      </section>
    </div>
  </main>;
}
