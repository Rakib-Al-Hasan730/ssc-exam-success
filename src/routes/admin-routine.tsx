import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { CalendarDays, FileUp, Layers3, ShieldCheck, UploadCloud } from "lucide-react";
import { toast } from "sonner";
import { RequireAuth } from "@/hooks/use-auth";
import { useLang } from "@/lib/i18n";
import { card, btn, input, meta } from "@/components/site-shell";
import { UDVASH_PROGRAM, STAGE_META, UDVASH_ROUTINE, formatRoutineDate } from "@/lib/udvash-routine";
import { supabase } from "@/integrations/supabase/client";
import type { SupabaseClient } from "@supabase/supabase-js";

export const Route=createFileRoute("/admin-routine")({
  head:()=>meta("Routine & Question Manager","Manage the UDVASH SSC Model Test 2027 routine and question bank."),
  component:()=> <RequireAuth admin><AdminRoutine /></RequireAuth>,
});
const db=supabase as unknown as SupabaseClient<any>;
type RoutineEvent={id:string;stage:number;sequence_no:number;girls_exam_date:string;boys_exam_date:string;subject_bn:string;syllabus:string;status:string;};
type ParsedCq={subject:string;stem:string;parts:string[];error?:string};
function parseCqBulk(source:string):ParsedCq[]{
  try{
    const parsed=JSON.parse(source);
    if(!Array.isArray(parsed))return [{subject:"",stem:"",parts:[],error:"JSON-এর root অবশ্যই Array হতে হবে।"}];
    return parsed.map((row:any)=>({subject:String(row.subject??"").trim(),stem:String(row.stem??"").trim(),parts:Array.isArray(row.parts)?row.parts.map((x:any)=>String(x).trim()):[],...(!row.subject||!row.stem||!Array.isArray(row.parts)||row.parts.length!==4||row.parts.some((x:any)=>!String(x).trim())?{error:"subject, stem এবং চারটি parts আবশ্যক।"}:{})}));
  }catch{return source.trim()?[{subject:"",stem:"",parts:[],error:"JSON format সঠিক নয়।"}]:[];}
}
function AdminRoutine(){
 const {t}=useLang();const qc=useQueryClient();const [stage,setStage]=useState("1");const [bulk,setBulk]=useState("");const [selectedEvent,setSelectedEvent]=useState("");const [busy,setBusy]=useState(false);
 const programQuery=useQuery({queryKey:["udvash-admin-program"],queryFn:async()=>{const {data,error}=await db.from("exam_programs").select("id,is_published").eq("slug",UDVASH_PROGRAM.slug).maybeSingle();if(error)throw error;return data;}});
 const eventsQuery=useQuery({queryKey:["udvash-admin-events"],enabled:!!programQuery.data?.id,queryFn:async()=>{const {data,error}=await db.from("routine_events").select("id,stage,sequence_no,girls_exam_date,boys_exam_date,subject_bn,syllabus,status").eq("program_id",programQuery.data.id).order("stage").order("sequence_no");if(error)throw error;return data as RoutineEvent[];}});
 const parsed=useMemo(()=>parseCqBulk(bulk),[bulk]);const valid=parsed.filter(x=>!x.error);
 const refresh=()=>{void qc.invalidateQueries({queryKey:["udvash-admin-program"]});void qc.invalidateQueries({queryKey:["udvash-admin-events"]});void qc.invalidateQueries({queryKey:["udvash-routine-events"]});};
 const publishProgram=async()=>{if(!programQuery.data?.id)return;setBusy(true);const {error}=await db.from("exam_programs").update({is_published:!programQuery.data.is_published}).eq("id",programQuery.data.id);setBusy(false);if(error)return void toast.error(error.message);toast.success("Program publication updated.");refresh();};
 const publishEvent=async(e:RoutineEvent)=>{const {error}=await db.from("routine_events").update({status:e.status==="published"?"draft":"published"}).eq("id",e.id);if(error)return void toast.error(error.message);toast.success("Routine event updated.");refresh();};
 const importCq=async()=>{if(!selectedEvent)return void toast.error("প্রথমে Routine Event নির্বাচন করো।");if(!parsed.length||parsed.some(x=>x.error))return void toast.error("সব CQ ঠিকভাবে Preview করো।");if(parsed.length>100)return void toast.error("একবারে সর্বোচ্চ ১০০টি CQ Import করা যাবে।");setBusy(true);try{for(const q of valid){const {data,error}=await db.from("cq_questions").insert({subject:q.subject,stem:q.stem,parts:q.parts}).select("id").single();if(error)throw error;const {error:linkError}=await db.from("routine_event_cqs").insert({routine_event_id:selectedEvent,cq_question_id:data.id,position:valid.indexOf(q)});if(linkError){await db.from("cq_questions").delete().eq("id",data.id);throw linkError;}}toast.success(`${valid.length}টি CQ Import হয়েছে।`);setBulk("");refresh();}catch(e){toast.error(e instanceof Error?e.message:"CQ Import করা যায়নি।");}finally{setBusy(false);}};
 if(programQuery.isLoading)return <div className="mx-auto max-w-6xl px-4 py-16 text-center text-muted-foreground">Loading routine manager…</div>;
 if(programQuery.error||!programQuery.data)return <main className="mx-auto max-w-5xl px-4 py-8 sm:py-12"><div className={card}><div className="flex items-center gap-3"><ShieldCheck className="h-6 w-6 text-primary"/><h1 className="font-display text-2xl font-extrabold text-foreground">Routine & Question Manager</h1></div><p className="mt-3 text-sm leading-6 text-muted-foreground">Routine database migration is not installed yet. The migration and seed schedule are committed on this feature branch. Production database has intentionally not been changed. After approval, apply the migration to the intended environment to activate the manager.</p><p className="mt-3 text-xs text-muted-foreground">If this is an unexpected database error: {programQuery.error?.message??"Program record not found."}</p><Link to="/admin" className="mt-5 inline-flex text-sm font-bold text-primary hover:underline">← Back to Admin Dashboard</Link></div></main>;
 const events=eventsQuery.data??[];
 return <main className="mx-auto max-w-6xl space-y-6 px-4 py-7 sm:py-10">
  <section className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#081B3F] via-[#12306E] to-[#1D4ED8] p-6 text-white sm:p-8"><p className="text-xs font-extrabold uppercase tracking-[.16em] text-blue-100">RAKIB EDUCATION · ADMIN</p><h1 className="mt-2 font-display text-2xl font-extrabold sm:text-3xl">Routine & Question Manager</h1><p className="mt-2 text-sm text-blue-100">{UDVASH_PROGRAM.title}</p><button type="button" disabled={busy} onClick={()=>void publishProgram()} className="mt-5 rounded-xl border border-white/25 bg-white/10 px-4 py-2 text-sm font-bold hover:bg-white/15">{programQuery.data.is_published?"Unpublish program":"Publish program"}</button></section>
  <section className={card}><div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-display text-lg font-extrabold text-foreground">Routine schedule</h2><p className="mt-1 text-xs text-muted-foreground">৩০টি Chapter Test · ১০টি MCQ Booster · ১২টি Final Model Test</p></div><span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-bold text-primary">{events.length} events</span></div>
   <div className="mt-4 flex flex-wrap gap-2">{STAGE_META.map(s=><button key={s.stage} type="button" onClick={()=>setStage(String(s.stage))} className={`rounded-full border px-3 py-1.5 text-xs font-bold ${stage===String(s.stage)?"border-primary bg-primary text-primary-foreground":"border-border text-muted-foreground"}`}>{s.titleBn} ({s.count})</button>)}</div>
   {eventsQuery.isLoading?<p className="py-6 text-sm text-muted-foreground">Loading events…</p>:events.filter(e=>e.stage===Number(stage)).map(e=><div key={e.id} className="mt-3 flex flex-col gap-2 rounded-xl border border-border/70 p-3 sm:flex-row sm:items-center sm:justify-between"><div className="min-w-0"><p className="font-bold text-foreground">{e.sequence_no}. {e.subject_bn}</p><p className="mt-1 text-xs text-muted-foreground">Girls: {formatRoutineDate(e.girls_exam_date,"en")} · Boys: {formatRoutineDate(e.boys_exam_date,"en")}</p><p className="mt-1 text-xs text-muted-foreground">{e.syllabus}</p></div><button type="button" onClick={()=>void publishEvent(e)} className="rounded-lg border border-border px-3 py-2 text-xs font-bold">{e.status==="published"?"Unpublish":"Publish"}</button></div>)}
  </section>
  <section className={card}><div className="flex items-center gap-2"><FileUp className="h-5 w-5 text-primary"/><h2 className="font-display text-lg font-extrabold text-foreground">CQ Bulk Import</h2></div><p className="mt-1 text-sm text-muted-foreground">Gemini OCR Text-কে নিচের JSON Format-এ সাজিয়ে একসঙ্গে সর্বোচ্চ ১০০টি CQ Preview ও Import করো। প্রতিটি প্রশ্নের উদ্দীপক এবং ক/খ/গ/ঘ আলাদা থাকবে।</p>
   <label className="mt-4 block text-xs font-bold text-foreground" htmlFor="routine-event">Routine event</label><select id="routine-event" value={selectedEvent} onChange={e=>setSelectedEvent(e.target.value)} className={input+" mt-1"}><option value="">Select event</option>{events.map(e=><option key={e.id} value={e.id}>{e.subject_bn} · Test {e.sequence_no} · Step {e.stage}</option>)}</select>
   <label className="mt-4 block text-xs font-bold text-foreground" htmlFor="cq-bulk-json">CQ JSON</label><textarea id="cq-bulk-json" rows={9} value={bulk} onChange={e=>setBulk(e.target.value)} className={input+" mt-1 font-mono text-xs"} placeholder={'[{"subject":"physics","stem":"উদ্দীপক...","parts":["ক প্রশ্ন","খ প্রশ্ন","গ প্রশ্ন","ঘ প্রশ্ন"]}]'}/>
   {parsed.length>0&&<div className="mt-3 rounded-xl bg-secondary/60 p-3"><p className="text-sm font-bold text-foreground">Preview: {valid.length} valid / {parsed.length-valid.length} errors</p>{parsed.slice(0,5).map((q,i)=><p key={i} className="mt-2 break-words text-xs text-muted-foreground">{i+1}. {q.stem||"Invalid question"} {q.error&&<span className="text-destructive">— {q.error}</span>}</p>)}</div>}
   <button type="button" disabled={busy||!selectedEvent||!valid.length||parsed.some(x=>x.error)} onClick={()=>void importCq()} className={btn+" mt-4"}><UploadCloud className="h-4 w-4"/>{busy?"Importing…":"Import valid CQ questions"}</button>
  </section>
  <section className={card}><div className="flex items-center gap-2"><Layers3 className="h-5 w-5 text-primary"/><h2 className="font-display text-lg font-extrabold text-foreground">Next workflow</h2></div><p className="mt-2 text-sm leading-6 text-muted-foreground">Attach existing MCQs, upload original/stimulus images, review typed and handwritten answer sheets, grade ক/খ/গ/ঘ and publish feedback. The database schema is prepared additively; these controls will be enabled in the next implementation pass.</p></section>
  <Link to="/admin" className="inline-flex text-sm font-bold text-primary hover:underline">← Back to Admin Dashboard</Link>
 </main>;
}
