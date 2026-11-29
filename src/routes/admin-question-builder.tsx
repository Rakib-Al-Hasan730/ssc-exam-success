import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { FileUp, CheckCircle2, AlertCircle, Save, ArrowLeft } from "lucide-react";
import { RequireAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { card, btn, btnLight, input, meta } from "@/components/site-shell";
import type { SupabaseClient } from "@supabase/supabase-js";

export const Route = createFileRoute("/admin-question-builder")({
  head: () => meta("Universal Question Builder", "Build and attach MCQ, CQ and short questions in one place."),
  component: () => <RequireAuth admin><UniversalQuestionBuilder /></RequireAuth>,
});
const db = supabase as unknown as SupabaseClient;
type EventRow = {id:string;stage:number;sequence_no:number;subject:string;subject_bn:string;duration_minutes:number;total_marks:number|null;status:string;exam_format:string};
type MCQ = {question:string;options:string[];correct:number;error?:string};
type CQ = {stem:string;parts:string[];error?:string};
type ShortQ = {question:string;answer:string;error?:string};

function parseMcq(source:string):MCQ[] {
 const lines=source.replace(/\r/g,"").split("\n");const starts:number[]=[];
 lines.forEach((line,i)=>{if(/^\s*(?:Q(?:uestion)?\s*)?\d+\s*[.)।:-]\s*\S/i.test(line))starts.push(i);});
 return starts.map((start,i)=>{
  const block=lines.slice(start,starts[i+1]??lines.length);const first=block[0]?.match(/^\s*(?:Q(?:uestion)?\s*)?\d+\s*[.)।:-]\s*(.*)$/i);
  const q=[first?.[1]??""];const opts=new Map<string,string>();let answer="";let reading=false;
  for(const raw of block.slice(1)){const line=raw.trim();if(!line)continue;
   const a=line.match(/^(?:answer|ans|correct(?:\s+answer)?|সঠিক\s*উত্তর|উত্তর)\s*[:：-]?\s*([A-Dকখগঘ1-4])\s*$/i);if(a){answer=(a[1]??"").toUpperCase();continue;}
   const o=line.match(/^([A-Dকখগঘ])\s*[).:：-]\s*(.+)$/i);if(o){reading=true;opts.set((o[1]??"").toUpperCase(),(o[2]??"").trim());}
   else if(!reading)q.push(line);else{const k=Array.from(opts.keys()).pop();if(k)opts.set(k,(opts.get(k)??"")+" "+line);}
  }
  const labels=["A","B","C","D"].every(k=>opts.has(k))?["A","B","C","D"]:["ক","খ","গ","ঘ"];
  const options=labels.map(k=>opts.get(k)??"");const answerLabels=["A","B","C","D","ক","খ","গ","ঘ","1","2","3","4"];const n=answerLabels.indexOf(answer);const correct=n<4?n:n<8?n-4:n-8;const question=q.join(" ").trim();
  const error=!question?"প্রশ্ন নেই":options.some(x=>!x)?"চারটি Option পূর্ণ নয়":n<0?"Answer নেই":undefined;
  return {question,options,correct,...(error?{error}:{})};
 });
}
function parseCq(source:string):CQ[] {
 const blocks=source.replace(/\r/g,"").split(/(?=^\s*(?:CQ\s*)?\d+\s*[.)।:-])/gim).filter(x=>x.trim());
 return blocks.map(block=>{const lines=block.split("\n").map(x=>x.trim()).filter(Boolean);const stem=lines.filter(x=>!/^([কখগঘ]|[a-d])\s*[).:：-]/i.test(x)&&!/^উদ্দীপক\s*[:：-]?/i.test(x)&&!/^CQ\s*\d+/i.test(x)&&!/^\d+\s*[.)।:-]/.test(x)).join("\n").trim()||lines.find(x=>/^উদ্দীপক\s*[:：-]?/i.test(x))?.replace(/^উদ্দীপক\s*[:：-]?\s*/i,"")||"";
 const parts=["ক","খ","গ","ঘ"].map(label=>{const re=new RegExp("^"+label+"\\s*[).:：-]\\s*(.*)$");return lines.find(x=>re.test(x))?.replace(re,"$1")??"";});
 const error=!stem?"উদ্দীপক/Stem নেই":parts.some(x=>!x)?"ক/খ/গ/ঘ চারটি অংশ প্রয়োজন":undefined;return {stem,parts,...(error?{error}:{})};});
}
function parseShort(source:string):ShortQ[] {
 const lines=source.replace(/\r/g,"").split("\n");const starts:number[]=[];lines.forEach((line,i)=>{if(/^\s*\d+\s*[.)।:-]\s*\S/.test(line))starts.push(i);});
 return starts.map((start,i)=>{const block=lines.slice(start,starts[i+1]??lines.length);const first=block[0]?.replace(/^\s*\d+\s*[.)।:-]\s*/,"")??"";const answer=block.slice(1).filter(x=>/^\s*(?:answer|উত্তর)\s*[:：-]/i.test(x)).map(x=>x.replace(/^\s*(?:answer|উত্তর)\s*[:：-]\s*/i,"")).join("\n").trim();const question=[first,...block.slice(1).filter(x=>!/^\s*(?:answer|উত্তর)\s*[:：-]/i.test(x))].join("\n").trim();return {question,answer,...(!question?{error:"প্রশ্ন নেই"}:{})};});
}
function UniversalQuestionBuilder(){
 const qc=useQueryClient();const [eventId,setEventId]=useState("");const [mcqText,setMcqText]=useState("");const [cqText,setCqText]=useState("");const [shortText,setShortText]=useState("");const [mcqRequired,setMcqRequired]=useState("30");const [cqTotal,setCqTotal]=useState("3");const [cqAttempt,setCqAttempt]=useState("2");const [shortTotal,setShortTotal]=useState("7");const [shortAttempt,setShortAttempt]=useState("5");const [duration,setDuration]=useState("90");const [marks,setMarks]=useState("60");const [busy,setBusy]=useState(false);
 const events=useQuery({queryKey:["universal-builder-events"],queryFn:async()=>{const {data,error}=await db.from("routine_events").select("id,stage,sequence_no,subject,subject_bn,duration_minutes,total_marks,status,exam_format,exam_programs!inner(slug)").eq("exam_programs.slug","ssc-model-test-2027-science").order("stage").order("sequence_no");if(error)throw error;return (data??[]) as EventRow[];}});
 const mcqs=useMemo(()=>parseMcq(mcqText),[mcqText]);const cqs=useMemo(()=>parseCq(cqText),[cqText]);const shorts=useMemo(()=>parseShort(shortText),[shortText]);
 const selected=events.data?.find(x=>x.id===eventId);
 const onSelect=(id:string)=>{setEventId(id);const row=events.data?.find(x=>x.id===id);if(row){setDuration(String(row.duration_minutes||90));setMarks(String(row.total_marks??60));if(row.stage===2){setMcqRequired(String(row.total_marks??50));setCqTotal("0");setCqAttempt("0");setShortTotal("0");setShortAttempt("0");}else{setMcqRequired("30");setCqTotal("3");setCqAttempt("2");setShortTotal("7");setShortAttempt("5");}}};
 const valid=mcqs.every(x=>!x.error)&&cqs.every(x=>!x.error)&&shorts.every(x=>!x.error);
 const save=async()=>{if(!selected)return toast.error("প্রথমে পরীক্ষা নির্বাচন করো।");if(!mcqs.length&&!cqs.length&&!shorts.length)return toast.error("কমপক্ষে একটি প্রশ্ন যোগ করো।");if(!valid)return toast.error("Preview-এর ভুলগুলো আগে ঠিক করো।");setBusy(true);try{
  const current=[["MCQ",mcqs.length,Number(mcqRequired)],["CQ",cqs.length,Number(cqTotal)],["Short",shorts.length,Number(shortTotal)]] as const;
  for(const [name,count,expected] of current)if(expected>0&&count!==expected)throw new Error(name+" প্রশ্ন "+expected+"টি হওয়ার কথা; পাওয়া গেছে "+count+"টি।");
  if(Number(cqAttempt)>Number(cqTotal)||Number(shortAttempt)>Number(shortTotal))throw new Error("Attempt সংখ্যা মোট প্রশ্নের বেশি হতে পারবে না।");
  if(mcqs.length){const rows=mcqs.map(x=>({subject:selected.subject,question:x.question,options:x.options,chapter_id:null,explanation:"",difficulty:"medium",set_name:"Builder · Stage "+selected.stage+" · Test "+selected.sequence_no}));const {data,error}=await db.from("mcq_questions").insert(rows).select("id");if(error)throw error;const ids=(data??[]).map((x:{id:string})=>x.id);const {error:answerError}=await db.from("mcq_answers").insert(mcqs.map((x,i)=>({question_id:ids[i],correct:x.correct})));if(answerError)throw answerError;const {error:linkError}=await db.from("routine_event_mcqs").insert(ids.map((id,i)=>({routine_event_id:eventId,question_id:id,position:i+1})));if(linkError)throw linkError;}
  if(cqs.length){const {data,error}=await db.from("cq_questions").insert(cqs.map(x=>({subject:selected.subject,stem:x.stem,parts:x.parts}))).select("id");if(error)throw error;const {error:linkError}=await db.from("routine_event_cqs").insert((data??[]).map((x:{id:string},i:number)=>({routine_event_id:eventId,cq_question_id:x.id,position:i+1})));if(linkError)throw linkError;}
  if(shorts.length){const {data,error}=await db.from("short_questions").insert(shorts.map(x=>({subject:selected.subject,question:x.question,marks:2}))).select("id");if(error)throw error;const ids=(data??[]).map((x:{id:string})=>x.id);const answerRows=shorts.map((x,i)=>({question_id:ids[i],answer:x.answer})).filter(x=>x.answer);if(answerRows.length){const {error:answerError}=await db.from("short_question_answers").insert(answerRows);if(answerError)throw answerError;}const {error:linkError}=await db.from("routine_event_short_questions").insert(ids.map((id,i)=>({routine_event_id:eventId,short_question_id:id,position:i+1})));if(linkError)throw linkError;}
  const {error:configError}=await db.from("routine_events").update({mcq_required:Number(mcqRequired),cq_total:Number(cqTotal),cq_attempt:Number(cqAttempt),short_total:Number(shortTotal),short_attempt:Number(shortAttempt),duration_minutes:Number(duration),total_marks:Number(marks),mcq_marks:Number(mcqRequired),cq_marks:Number(cqAttempt)*10,short_marks:Number(shortAttempt)*2}).eq("id",eventId);if(configError)throw configError;
  toast.success("প্রশ্নগুলো Model Test-এ যুক্ত হয়েছে।");setMcqText("");setCqText("");setShortText("");await qc.invalidateQueries({queryKey:["universal-builder-events"]});
 }catch(e){toast.error(e instanceof Error?e.message:"প্রশ্ন সংরক্ষণ করা যায়নি।");}finally{setBusy(false);}};
 const panel=card+" rounded-2xl border border-border/70 bg-card p-4 shadow-sm";
 return <main className="page-container space-y-5 py-8"><div className="flex items-center gap-3"><Link to="/admin-routine" className={btnLight}><ArrowLeft className="h-4 w-4"/> Routine Manager</Link><div><h1 className="font-display text-2xl font-extrabold text-foreground">Universal Question Builder</h1><p className="text-sm text-muted-foreground">এক জায়গায় MCQ, CQ ও Short Question যোগ করো</p></div></div>
 <section className={panel}><h2 className="mb-3 font-bold text-foreground">১. পরীক্ষা নির্বাচন</h2><select className={input} value={eventId} onChange={e=>onSelect(e.target.value)}><option value="">Routine / Model Test নির্বাচন করো</option>{(events.data??[]).map(e=><option key={e.id} value={e.id}>Stage {e.stage} · Test {e.sequence_no} · {e.subject_bn}</option>)}</select>{selected&&<p className="mt-2 text-sm text-muted-foreground">{selected.duration_minutes||duration} মিনিট · {selected.total_marks??marks} নম্বর · {selected.exam_format}</p>}</section>
 <section className={panel}><h2 className="mb-3 font-bold text-foreground">২. Exam Settings</h2><div className="grid grid-cols-2 gap-3 md:grid-cols-4">{[["সময় (মিনিট)",duration,setDuration],["মোট নম্বর",marks,setMarks],["MCQ সংখ্যা",mcqRequired,setMcqRequired],["CQ মোট",cqTotal,setCqTotal],["CQ উত্তর",cqAttempt,setCqAttempt],["Short মোট",shortTotal,setShortTotal],["Short উত্তর",shortAttempt,setShortAttempt]].map(([label,value,setter])=><label key={label as string} className="text-xs font-semibold text-muted-foreground">{label as string}<input type="number" min="0" className={input+" mt-1"} value={value as string} onChange={e=>(setter as (v:string)=>void)(e.target.value)}/></label>)}</div></section>
 <section className={panel}><h2 className="font-bold text-foreground">৩. MCQ Import · {mcqs.length}টি</h2><p className="my-2 text-xs text-muted-foreground">১. প্রশ্ন ২. A-D / ক-ঘ চারটি Option ৩. Answer: A</p><textarea rows={9} className={input+" font-mono text-sm"} value={mcqText} onChange={e=>setMcqText(e.target.value)} placeholder={"1. প্রশ্ন লিখো\nA. Option 1\nB. Option 2\nC. Option 3\nD. Option 4\nAnswer: B"}/><Preview rows={mcqs.map((x,i)=>({title:"MCQ "+(i+1),body:x.question,error:x.error}))}/></section>
 <section className={panel}><h2 className="font-bold text-foreground">৪. CQ Import · {cqs.length}টি</h2><p className="my-2 text-xs text-muted-foreground">প্রতি CQ: CQ 1, উদ্দীপক, ক), খ), গ), ঘ) — প্রতি লাইনে একটি অংশ</p><textarea rows={8} className={input+" text-sm"} value={cqText} onChange={e=>setCqText(e.target.value)} placeholder={"CQ 1\nউদ্দীপক: উদ্দীপক লিখো\nক) প্রশ্ন\nখ) প্রশ্ন\nগ) প্রশ্ন\nঘ) প্রশ্ন"}/><Preview rows={cqs.map((x,i)=>({title:"CQ "+(i+1),body:x.stem,error:x.error}))}/></section>
 <section className={panel}><h2 className="font-bold text-foreground">৫. Short Question Import · {shorts.length}টি</h2><p className="my-2 text-xs text-muted-foreground">প্রতি প্রশ্ন নম্বর দিয়ে শুরু; উত্তর ঐচ্ছিক।</p><textarea rows={7} className={input+" text-sm"} value={shortText} onChange={e=>setShortText(e.target.value)} placeholder={"1. সংক্ষিপ্ত প্রশ্ন লিখো\nAnswer: উত্তর লিখো\n2. পরের প্রশ্ন"}/><Preview rows={shorts.map((x,i)=>({title:"Short "+(i+1),body:x.question,error:x.error}))}/></section>
 <section className={panel}><div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-bold text-foreground">৬. Final Check</h2><p className="text-sm text-muted-foreground">MCQ {mcqs.length} · CQ {cqs.length} · Short {shorts.length}</p></div><button type="button" disabled={busy||!eventId} onClick={()=>void save()} className={btn}><Save className="h-4 w-4"/>{busy?"Saving...":"Save & Attach to Test"}</button></div></section>
 </main>;
}
function Preview({rows}:{rows:{title:string;body:string;error?:string}[]}){if(!rows.length)return null;return <div className="mt-3 space-y-2">{rows.map((x,i)=><div key={i} className="rounded-lg border border-border/60 p-3 text-sm"><div className="flex items-center gap-2 font-semibold">{x.error?<AlertCircle className="h-4 w-4 text-destructive"/>:<CheckCircle2 className="h-4 w-4 text-emerald-600"/>}{x.title}</div><p className="mt-1 whitespace-pre-wrap text-muted-foreground">{x.body}</p>{x.error&&<p className="mt-1 text-xs text-destructive">{x.error}</p>}</div>)}</div>}
