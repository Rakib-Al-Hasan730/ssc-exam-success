import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { ArrowLeft, ArrowRight, BookOpen, CalendarDays, GraduationCap, Radio, Trophy, TrendingUp } from "lucide-react";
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

const config: Record<Category,{title:string;bn:string;description:string;icon:typeof Trophy;theme:string}> = {
  model:{title:"Model Test Analysis",bn:"মডেল টেস্ট বিশ্লেষণ",description:"Stage-wise routine tests, published scores and detailed reports.",icon:GraduationCap,theme:"from-violet-100 via-white to-indigo-50"},
  practice:{title:"Practice Exam Analysis",bn:"প্র্যাকটিস পরীক্ষা বিশ্লেষণ",description:"Subject and chapter practice history, accuracy and score trends.",icon:BookOpen,theme:"from-sky-100 via-white to-cyan-50"},
  live:{title:"Live Exam Analysis",bn:"লাইভ পরীক্ষা বিশ্লেষণ",description:"Published live exam scores, pending evaluations and result reports.",icon:Radio,theme:"from-teal-100 via-white to-emerald-50"},
  overall:{title:"Overall Performance",bn:"সামগ্রিক পারফরম্যান্স",description:"Your combined exam record, average score, strengths and areas to improve.",icon:Trophy,theme:"from-amber-100 via-white to-orange-50"},
};

function CategoryReport(){
  const {category:rawCategory}=Route.useParams();
  const category=(["model","practice","live","overall"].includes(rawCategory)?rawCategory:"overall") as Category;
  const {user}=useAuth();
  const {t,lang}=useLang();
  const [stageFilter,setStageFilter]=useState<"all"|"1"|"2"|"3">("all");
  const {data:rows=[],isLoading,error}=useQuery({
    queryKey:["student-category-report",user?.id],
    enabled:!!user?.id,
    queryFn:async()=>{
      const db=supabase as any;
      const [practiceQ,liveQ,routineQ]=await Promise.all([
        supabase.from("exam_attempts").select("id,subject,correct,total,created_at,attempt_type").eq("user_id",user!.id).order("created_at",{ascending:false}),
        supabase.from("live_exam_attempts").select("id,exam_id,score,total,submitted_at,started_at").eq("user_id",user!.id).not("submitted_at","is",null).order("started_at",{ascending:false}),
        db.from("routine_exam_attempts").select("id,routine_event_id,status,total_score,submitted_at,created_at").eq("user_id",user!.id).in("status",["submitted","graded"]).order("created_at",{ascending:false}),
      ]);
      if(practiceQ.error)throw practiceQ.error;if(liveQ.error)throw liveQ.error;if(routineQ.error)throw routineQ.error;
      const routines=routineQ.data??[];
      const eventIds=[...new Set(routines.map((x:any)=>x.routine_event_id))];
      const examIds=[...new Set((liveQ.data??[]).map(x=>x.exam_id))];
      const [eventsQ,examsQ]=await Promise.all([
        eventIds.length?db.from("routine_events").select("id,subject,subject_bn,total_marks,stage,sequence_no,set_no,set_label").in("id",eventIds):Promise.resolve({data:[],error:null}),
        examIds.length?db.from("live_exams").select("id,title,subject,routine_event_id,show_result").in("id",examIds):Promise.resolve({data:[],error:null}),
      ]);
      if(eventsQ.error)throw eventsQ.error;if(examsQ.error)throw examsQ.error;
      const eventMap=new Map<string, any>((eventsQ.data??[]).map((x:any)=>[x.id,x]));
      const examMap=new Map<string, any>((examsQ.data??[]).map((x:any)=>[x.id,x]));
      const modelRows:Row[]=routines.map((a:any)=>{
        const e:any=eventMap.get(a.routine_event_id);const total=Number(e?.total_marks??0);
        const graded=a.status==="graded"&&a.total_score!==null&&total>0;
        return {id:a.id,kind:"model" as const,stage:Number(e?.stage??0),title:(e?.subject_bn||e?.subject||"Model Test")+" · Step "+(e?.stage??"—")+" · Test "+(e?.sequence_no??"—")+(e?.set_label?" · "+e.set_label:e?.set_no?" · Set "+e.set_no:""),subject:e?.subject??"",date:a.submitted_at??a.created_at,score:graded?Number(a.total_score):null,total,status:graded?"graded":"pending",href:"/model-test-result/"+a.id};
      });
      const practiceRows:Row[]=(practiceQ.data??[]).map(a=>({id:a.id,kind:"practice" as const,title:a.attempt_type?String(a.attempt_type):"Practice Exam",subject:a.subject??"",date:a.created_at,score:Number(a.correct??0),total:Number(a.total??0),status:"graded",href:"/result?id="+a.id}));
      const liveRows:Row[]=(liveQ.data??[]).map(a=>{
        const e:any=examMap.get(a.exam_id);const graded=e?.show_result===true&&a.score!==null&&Number(a.total??0)>0;
        return {id:a.id,kind:"live" as const,title:e?.title??"Live Exam",subject:e?.subject??"",date:a.submitted_at??a.started_at,score:graded?Number(a.score):null,total:Number(a.total??0),status:graded?("graded" as const):("pending" as const),href:"/result?id="+a.id+"&live=true"};
      }).filter(row=>{const source=(liveQ.data??[]).find(a=>a.id===row.id);const exam=source?examMap.get(source.exam_id):undefined;return !exam?.routine_event_id||!eventIds.includes(exam.routine_event_id);});
      return [...modelRows,...practiceRows,...liveRows].sort((a,b)=>new Date(b.date).getTime()-new Date(a.date).getTime());
    },
  });
  const visible=rows.filter(row=>(category==="overall"||row.kind===category)&&(category!=="model"||stageFilter==="all"||row.stage===Number(stageFilter)));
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
  return <main className="min-h-[85vh] bg-[radial-gradient(ellipse_at_top_left,rgba(99,102,241,.08),transparent_38%),var(--surface-muted)] px-4 py-7 sm:py-9">
    <div className="mx-auto max-w-6xl space-y-5">
      <Link to="/results" className="inline-flex items-center gap-2 rounded-xl border border-border bg-card px-3 py-2 text-sm font-bold text-foreground shadow-sm transition hover:bg-muted"><ArrowLeft className="h-4 w-4"/>{t("Back to Results","ফলাফলে ফিরে যাও")}</Link>
      <section className={"relative overflow-hidden rounded-[1.8rem] border border-white/90 bg-gradient-to-br "+metaInfo.theme+" p-5 shadow-sm sm:p-7"}>
        <div className="absolute -right-10 -top-12 h-40 w-40 rounded-full border border-white/80"/><div className="relative flex flex-wrap items-start justify-between gap-4">
          <div><span className="inline-flex items-center gap-2 rounded-full border border-white/90 bg-white/70 px-3 py-1.5 text-[11px] font-extrabold tracking-wide text-slate-600">RAKIB’S EDUCATION · PERFORMANCE REPORT</span><h1 className="mt-3 font-display text-2xl font-extrabold text-slate-800 sm:text-3xl">{t(metaInfo.title,metaInfo.bn)}</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">{metaInfo.description}</p></div>
          <span className="grid h-14 w-14 place-items-center rounded-2xl border border-white bg-white/75 text-slate-700 shadow-sm"><Icon className="h-6 w-6"/></span>
        </div>
        <div className="relative mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {[{label:t("Exam records","মোট পরীক্ষা"),value:visible.length},{label:t("Graded","মূল্যায়িত"),value:graded.length},{label:t("Average","গড়"),value:average===null?"—":average+"%"},{label:t("Best score","সর্বোচ্চ"),value:best===null?"—":best+"%"}].map(s=><div key={s.label} className="rounded-xl border border-white/90 bg-white/75 p-3 shadow-sm"><p className="text-[11px] font-semibold text-slate-500">{s.label}</p><p className="mt-1 font-display text-2xl font-extrabold text-slate-800">{typeof s.value==="number"?number(s.value):s.value}</p></div>)}
        </div>
      </section>
      {category==="model" && <section className="rounded-2xl border border-violet-200/70 bg-gradient-to-r from-violet-50 via-white to-fuchsia-50 p-4 shadow-sm dark:border-violet-900/50 dark:from-violet-950/30 dark:via-card dark:to-fuchsia-950/20"><div className="mb-3 flex flex-wrap items-center justify-between gap-2"><div><h2 className="text-sm font-extrabold text-violet-950 dark:text-violet-100">{t("Choose Model Test Step","মডেল টেস্টের স্টেপ বেছে নাও")}</h2><p className="mt-1 text-xs text-violet-800/70 dark:text-violet-200/70">{t("Filter your submitted routine tests by stage.","স্টেপ অনুযায়ী জমা দেওয়া পরীক্ষাগুলো দেখো।")}</p></div><span className="rounded-full bg-white/80 px-3 py-1 text-[11px] font-bold text-violet-800 dark:bg-violet-900/60 dark:text-violet-100">{number(visible.length)} {t("shown","টি দেখানো হচ্ছে")}</span></div><div className="grid grid-cols-4 gap-2">{([{value:"all",label:t("All","সব")},{value:"1",label:"Step 1"},{value:"2",label:"Step 2"},{value:"3",label:"Step 3"}] as const).map(item=><button key={item.value} type="button" aria-pressed={stageFilter===item.value} onClick={()=>setStageFilter(item.value)} className={"min-h-10 rounded-xl border px-2 text-xs font-extrabold transition "+(stageFilter===item.value?"border-violet-700 bg-gradient-to-r from-violet-700 to-fuchsia-600 text-white shadow-md":"border-violet-200 bg-white/80 text-violet-800 hover:border-violet-400 hover:bg-violet-50 dark:border-violet-800 dark:bg-violet-950/40 dark:text-violet-100")}>{item.label}</button>)}</div></section>}
      <section className="grid gap-3 lg:grid-cols-[1fr_1.2fr]">
        <article className="rounded-2xl border border-border/70 bg-card p-4 shadow-sm sm:p-5"><div className="flex items-center gap-2"><TrendingUp className="h-4 w-4 text-teal-600"/><h2 className="font-display font-extrabold">{t("Performance insights","পারফরম্যান্স বিশ্লেষণ")}</h2></div><p className="mt-3 text-sm text-muted-foreground">{t("Pending evaluations","মূল্যায়ন বাকি")}: <strong className="text-amber-700">{number(pending)}</strong></p><p className="mt-2 text-sm text-muted-foreground">{t("Completed graded attempts","সম্পন্ন মূল্যায়িত পরীক্ষা")}: <strong className="text-foreground">{number(graded.length)}</strong></p><Link to="/leaderboard" className="mt-4 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-sky-500 px-4 py-2.5 text-xs font-extrabold text-white shadow-sm"><Trophy className="h-4 w-4"/>{t("View central merit","কেন্দ্রীয় মেধাতালিকা")}</Link></article>
        <article className="rounded-2xl border border-border/70 bg-card p-4 shadow-sm sm:p-5"><h2 className="font-display font-extrabold">{t("Subject-wise performance","বিষয়ভিত্তিক পারফরম্যান্স")}</h2><div className="mt-4 space-y-3">{subjectStats.length?subjectStats.slice(0,8).map(s=><div key={s.subject}><div className="mb-1 flex justify-between gap-2 text-xs"><span className="font-bold text-foreground">{subjectName(s.subject,lang)}</span><span className="font-extrabold text-muted-foreground">{number(s.average)}% · {number(s.count)} {t("exams","টি")}</span></div><div className="h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-gradient-to-r from-violet-500 via-sky-500 to-teal-400" style={{width:s.average+"%"}}/></div></div>):<p className="text-sm text-muted-foreground">{t("Subject analysis will appear after graded results are available.","ফলাফল মূল্যায়িত হলে বিষয়ভিত্তিক বিশ্লেষণ দেখা যাবে।")}</p>}</div></article>
      </section>
      <section className="overflow-hidden rounded-2xl border border-border/70 bg-card shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/70 p-4 sm:p-5"><div><h2 className="font-display font-extrabold">{t("Exam history and detailed reports","পরীক্ষার ইতিহাস ও বিস্তারিত রিপোর্ট")}</h2><p className="mt-1 text-xs text-muted-foreground">{t("Open any record to view its full mark breakdown.","প্রতিটি পরীক্ষার পূর্ণ নম্বর বিভাজন দেখতে রেকর্ড খুলুন।")}</p></div><span className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-extrabold text-slate-700">{number(visible.length)} {t("records","টি রেকর্ড")}</span></div>
        {isLoading?<div className="space-y-3 p-5"><div className="h-14 animate-pulse rounded-xl bg-muted"/><div className="h-14 animate-pulse rounded-xl bg-muted"/></div>:error?<p role="alert" className="p-5 text-sm text-destructive">{error.message}</p>:visible.length?<div className="divide-y divide-border/70">{visible.map(row=>{const pct=row.score!==null&&row.total>0?Math.round(row.score/row.total*100):null;return <article key={row.kind+"-"+row.id} className="flex flex-wrap items-center gap-3 p-4 transition hover:bg-muted/30"><span className={"grid h-10 w-10 shrink-0 place-items-center rounded-xl "+(row.kind==="model"?"bg-violet-100 text-violet-700":row.kind==="live"?"bg-teal-100 text-teal-700":"bg-sky-100 text-sky-700")}>{row.kind==="model"?<GraduationCap className="h-5 w-5"/>:row.kind==="live"?<Radio className="h-5 w-5"/>:<BookOpen className="h-5 w-5"/>}</span><div className="min-w-0 flex-1"><p className="truncate text-sm font-extrabold text-foreground">{row.title}</p><p className="mt-1 text-xs text-muted-foreground">{subjectName(row.subject,lang)} · {fmt(row.date)}</p></div><div className="text-right">{pct===null?<span className="rounded-full bg-amber-100 px-2.5 py-1 text-[11px] font-bold text-amber-800">{t("Evaluation pending","মূল্যায়ন বাকি")}</span>:<><p className="font-display text-lg font-extrabold text-primary">{number(pct)}%</p><p className="text-[11px] text-muted-foreground">{number(row.score!)} / {number(row.total)}</p></>}</div>{row.status==="pending"&&row.kind==="live"?<span className="text-xs text-muted-foreground">{t("Awaiting publication","প্রকাশের অপেক্ষায়")}</span>:row.kind==="model"?<Link to="/model-test-result/$attemptId" params={{attemptId:row.id}} className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-border text-primary transition hover:bg-primary/5" aria-label={t("Open report","রিপোর্ট খুলুন")}><ArrowRight className="h-4 w-4"/></Link>:<Link to="/result" search={{id:row.id,live:row.kind==="live",timed:false}} className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-border text-primary transition hover:bg-primary/5" aria-label={t("Open report","রিপোর্ট খুলুন")}><ArrowRight className="h-4 w-4"/></Link>}</article>})}</div>:<div className="p-10 text-center"><CalendarDays className="mx-auto h-8 w-8 text-muted-foreground/50"/><p className="mt-3 text-sm font-bold text-foreground">{t("No results in this category yet.","এই বিভাগে এখনো কোনো ফলাফল নেই।")}</p><p className="mt-1 text-xs text-muted-foreground">{t("Submitted and graded attempts will appear here.","পরীক্ষা জমা ও মূল্যায়িত হলে এখানে দেখা যাবে।")}</p></div>}
      </section>
    </div>
  </main>;
}
