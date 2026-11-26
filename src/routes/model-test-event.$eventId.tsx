import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type ChangeEvent } from "react";
import { ArrowLeft, CheckCircle2, ChevronRight, FileImage, FileText, Save, Send, UploadCloud, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { RequireAuth, useAuth } from "@/hooks/use-auth";
import { useLang } from "@/lib/i18n";
import { card, btn, btnLight, input, meta } from "@/components/site-shell";
import { supabase } from "@/integrations/supabase/client";
import { formatRoutineDate } from "@/lib/udvash-routine";
import { hasRoutineCqContent } from "@/lib/routine-cq-submission";
import { removeRoutineCqAttachment, rollbackRoutineCqUpload } from "@/lib/routine-cq-files";
import type { SupabaseClient } from "@supabase/supabase-js";

export const Route=createFileRoute("/model-test-event/$eventId")({
 head:()=>meta("Routine Test","Read the scheduled question and submit your CQ answers."),
 component:()=> <RequireAuth><RoutineEventPage /></RequireAuth>,
});
const db=supabase as unknown as SupabaseClient;
type CqQuestion={id:string;subject:string;stem:string;parts:string[]};
type EventRow={id:string;stage:number;sequence_no:number;girls_exam_date:string;boys_exam_date:string;subject:string;subject_bn:string;syllabus:string;exam_format:string;duration_minutes:number;total_marks:number|null};
type CqLink={cq_question_id:string;position:number;cq_questions:CqQuestion[]|null};
type SavedSubmission={id:string;cq_question_id:string;answers:Record<string,string>;status:string;marks:number|null;part_marks:Record<string,number>|null;feedback:string;published_at:string|null};
type SavedSubmissionFile={id:string;submission_id:string;bucket_id:string;object_path:string;file_name:string};
const PARTS=["ক","খ","গ","ঘ"];
const partLabel=(part:string,index:number)=>/^\s*([A-D])(?:[).:]|\s)/i.exec(part)?.[1]?.toUpperCase()??PARTS[index]??String(index+1);
const MAX_FILE_BYTES=10*1024*1024;
const ALLOWED_TYPES=["image/jpeg","image/png","image/webp","application/pdf"];
function RoutineEventPage(){
 const {eventId}=Route.useParams();const {user}=useAuth();const {t,lang}=useLang();const qc=useQueryClient();
 const [answers,setAnswers]=useState<Record<string,Record<string,string>>>({});const [files,setFiles]=useState<Record<string,File[]>>({});const [busy,setBusy]=useState(false);const [religionTrack,setReligionTrack]=useState("");
 const eventQuery=useQuery({queryKey:["routine-event",eventId],queryFn:async()=>{const {data,error}=await db.from("routine_events").select("id,stage,sequence_no,girls_exam_date,boys_exam_date,subject,subject_bn,syllabus,exam_format,duration_minutes,total_marks").eq("id",eventId).maybeSingle();if(error)throw error;if(!data)throw new Error("এই পরীক্ষা পাওয়া যায়নি অথবা এখনো প্রকাশ করা হয়নি।");return data as EventRow;}});
 const questionsQuery=useQuery({queryKey:["routine-event-cqs",eventId,religionTrack],enabled:!!eventQuery.data&&(eventQuery.data.subject!=="religion"||!!religionTrack),queryFn:async()=>{let query=db.from("routine_event_cqs").select("cq_question_id,position,cq_questions(id,subject,stem,parts)").eq("routine_event_id",eventId);if(eventQuery.data?.subject==="religion")query=query.eq("religion_track",religionTrack);const {data,error}=await query.order("position");if(error)throw error;return (data??[]) as CqLink[];}});
 const mcqQuery=useQuery({queryKey:["routine-event-mcqs",eventId,religionTrack],enabled:!!eventQuery.data&&(eventQuery.data.subject!=="religion"||!!religionTrack),queryFn:async()=>{let query=db.from("routine_event_mcqs").select("question_id,position").eq("routine_event_id",eventId);if(eventQuery.data?.subject==="religion")query=query.eq("religion_track",religionTrack);const {data,error}=await query.order("position");if(error)throw error;return data??[];}});
 const mediaQuery=useQuery({queryKey:["routine-cq-media",eventId,religionTrack],enabled:!!questionsQuery.data?.length,queryFn:async()=>{const ids=(questionsQuery.data??[]).map((x:CqLink)=>x.cq_question_id);if(!ids.length)return [];const {data,error}=await db.from("cq_question_media").select("id,cq_question_id,bucket_id,object_path,media_kind,alt_text").in("cq_question_id",ids).order("position");if(error)throw error;return Promise.all((data??[]).map(async(row:{id:string;cq_question_id:string;bucket_id:string;object_path:string;media_kind:string;alt_text:string})=>{const {data:signed,error:signedError}=await supabase.storage.from(row.bucket_id).createSignedUrl(row.object_path,3600);if(signedError)throw signedError;return {...row,url:signed.signedUrl};}));}});
 const submissionsQuery=useQuery({queryKey:["routine-cq-submissions",eventId,user?.id],enabled:!!user?.id,queryFn:async()=>{const {data,error}=await db.rpc("get_own_routine_cq_submissions",{_event_id:eventId});if(error)throw error;return (data??[]) as SavedSubmission[];}});
 const submissionFilesQuery=useQuery({queryKey:["routine-cq-submission-files",eventId,user?.id],enabled:!!submissionsQuery.data?.length,queryFn:async()=>{const ids=(submissionsQuery.data??[]).map(row=>row.id);const {data,error}=await db.from("routine_cq_submission_files").select("id,submission_id,bucket_id,object_path,file_name").in("submission_id",ids);if(error)throw error;return (data??[]) as SavedSubmissionFile[];}});
 const existing=new Map((submissionsQuery.data??[]).map(s=>[s.cq_question_id,s]));
 const setAnswer=(questionId:string,part:string,value:string)=>setAnswers(prev=>({...prev,[questionId]:{...(prev[questionId]??{}),[part]:value}}));
 const deleteAnswerFile=async(file:SavedSubmissionFile)=>{const ownerSubmission=(submissionsQuery.data??[]).find(row=>row.id===file.submission_id);if(!ownerSubmission||!["draft","returned"].includes(ownerSubmission.status))return void toast.error("শুধু Draft বা সংশোধনের জন্য ফেরত আসা উত্তরের ফাইল মুছতে পারবে।");setBusy(true);try{await removeRoutineCqAttachment(async()=>await supabase.storage.from(file.bucket_id).remove([file.object_path]),async()=>await db.from("routine_cq_submission_files").delete().eq("id",file.id).eq("submission_id",file.submission_id).select("id"));toast.success("সংযুক্ত ফাইল মুছে ফেলা হয়েছে।");await qc.invalidateQueries({queryKey:["routine-cq-submission-files",eventId,user?.id]});}catch(error){toast.error(error instanceof Error?error.message:"ফাইল মুছতে সমস্যা হয়েছে।");}finally{setBusy(false);}};
 const onFiles=(questionId:string,event:ChangeEvent<HTMLInputElement>)=>{const picked=Array.from(event.target.files??[]);if(picked.some(f=>!ALLOWED_TYPES.includes(f.type)||f.size>MAX_FILE_BYTES)){toast.error("JPG, PNG, WEBP বা PDF; প্রতি ফাইল সর্বোচ্চ ১০ MB।");event.target.value="";return;}setFiles(prev=>({...prev,[questionId]:[...(prev[questionId]??[]),...picked].slice(0,10)}));event.target.value="";};
 const saveAll=async(submit:boolean)=>{
  if(!user?.id)return;const questions=(questionsQuery.data??[]).map(x=>x.cq_questions?.[0]??null).filter((x):x is CqQuestion=>!!x);if(!questions.length)return void toast.error("এই পরীক্ষার জন্য এখনো CQ যুক্ত করা হয়নি।");
  let persistedFileSubmissionIds=new Set<string>();
  if(submit){
   const submissionIds=questions.map(q=>existing.get(q.id)?.id).filter((id):id is string=>!!id);
   if(submissionIds.length){
    const {data:fileRows,error:fileQueryError}=await db.from("routine_cq_submission_files").select("submission_id").in("submission_id",submissionIds);
    if(fileQueryError)return void toast.error(fileQueryError.message);
    persistedFileSubmissionIds=new Set((fileRows??[]).map((row:{submission_id:string})=>row.submission_id));
   }
   const hasAnyAnswer=hasRoutineCqContent({questionIds:questions.map(q=>q.id),savedAnswers:Object.fromEntries(questions.map(q=>[q.id,existing.get(q.id)?.answers??{}])),currentAnswers:answers,persistedFileSubmissionIds,pendingFiles:files,submissionIdsByQuestion:Object.fromEntries(questions.map(q=>[q.id,existing.get(q.id)?.id??""]))});
   if(!hasAnyAnswer)return void toast.error("Final Submit করার আগে অন্তত একটি উত্তর লিখো অথবা খাতার ছবি/PDF যুক্ত করো।");
  }
  setBusy(true);
  try{
   for(const q of questions){
    const prior=existing.get(q.id);if(prior&&(prior.status==="submitted"||prior.status==="graded"))continue;
    const mergedAnswers={...(prior?.answers??{}),...(answers[q.id]??{})};const selected=files[q.id]??[];const hasQuestionContent=Object.values(mergedAnswers).some(value=>String(value).trim().length>0)||selected.length>0;if(!prior&&!hasQuestionContent)continue;
    const payload={routine_event_id:eventId,cq_question_id:q.id,user_id:user.id,answers:mergedAnswers,status:submit?"submitted":"draft",submitted_at:submit?new Date().toISOString():null};
    const {data,error}=await db.from("routine_cq_submissions").upsert({...payload,status:"draft",submitted_at:null},{onConflict:"routine_event_id,cq_question_id,user_id"}).select("id").single();if(error)throw error;
    for(const file of selected){
      const safeName=file.name.replace(/[^a-zA-Z0-9._-]/g,"_");
      const path=`${user.id}/${data.id}/${crypto.randomUUID()}-${safeName}`;
      const {error:uploadError}=await supabase.storage.from("routine-cq-answers").upload(path,file,{contentType:file.type,upsert:false});if(uploadError)throw uploadError;
      const {error:fileError}=await db.from("routine_cq_submission_files").insert({submission_id:data.id,bucket_id:"routine-cq-answers",object_path:path,file_name:file.name,content_type:file.type,file_size:file.size});
      if(fileError){await rollbackRoutineCqUpload(async()=>await supabase.storage.from("routine-cq-answers").remove([path]),fileError);}
      setFiles(prev=>({...prev,[q.id]:(prev[q.id]??[]).filter(pending=>pending!==file)}));
    }
    // Keep the insert/upsert as a draft for student RLS; finalize only after all attachments are saved.
    if(submit){
      const {error:submitError}=await db.from("routine_cq_submissions").update({status:"submitted",submitted_at:new Date().toISOString()}).eq("id",data.id);
      if(submitError)throw submitError;
    }
   }
   setFiles({});toast.success(submit?"উত্তর জমা দেওয়া হয়েছে।":"উত্তর Draft হিসেবে Save হয়েছে।");
   await qc.invalidateQueries({queryKey:["routine-cq-submissions",eventId,user.id]});
   await qc.invalidateQueries({queryKey:["routine-cq-submission-files",eventId,user.id]});
  }catch(error){toast.error(error instanceof Error?error.message:"উত্তর Save করা যায়নি।");}
  finally{setBusy(false);}
 };
 if(eventQuery.isLoading)return <div className="mx-auto max-w-4xl px-4 py-16 text-center text-muted-foreground">Loading test…</div>;
 if(eventQuery.error)return <main className="mx-auto max-w-4xl px-4 py-10"><div role="alert" className={card+" text-sm text-destructive"}>{eventQuery.error.message}<Link to="/model-test-2027" className="mt-4 block font-bold text-primary">← Routine</Link></div></main>;
 const event=eventQuery.data!;
 const questions=(questionsQuery.data??[]).map(x=>x.cq_questions?.[0]??null).filter((x):x is CqQuestion=>x!==null);
 return <main className="mx-auto max-w-4xl space-y-5 px-4 py-7 sm:py-10">
  <Link to="/model-test-2027" className="inline-flex items-center gap-2 text-sm font-bold text-primary hover:underline"><ArrowLeft className="h-4 w-4"/> {t("Back to routine","রুটিনে ফিরে যাও")}</Link>
  <section className="rounded-[2rem] bg-gradient-to-br from-[#081B3F] via-[#12306E] to-[#1D4ED8] p-6 text-white shadow-xl sm:p-8"><p className="text-xs font-bold uppercase tracking-widest text-blue-100">DEMO QUESTION SET · NOT OFFICIAL UDVASH</p><p className="mt-2 text-xs font-bold uppercase tracking-widest text-blue-100">STEP {event.stage} · TEST {event.sequence_no}</p><h1 className="mt-2 font-display text-2xl font-extrabold sm:text-3xl">{event.subject_bn}</h1><p className="mt-2 text-sm leading-6 text-blue-100">{event.syllabus}</p><p className="mt-3 text-xs text-blue-100">{formatRoutineDate(event.girls_exam_date,lang)} · Girls / {formatRoutineDate(event.boys_exam_date,lang)} · Boys</p></section>
   {event.subject==="religion"&&<section className={card}><h2 className="font-bold text-foreground">ধর্মীয় Track নির্বাচন করো</h2><p className="mt-1 text-xs text-muted-foreground">নিজের পাঠ্যবই অনুযায়ী একটি Track বেছে নাও। অন্য ধর্মের প্রশ্ন দেখানো হবে না।</p><select value={religionTrack} onChange={e=>setReligionTrack(e.target.value)} className={input+" mt-3"}><option value="">Track নির্বাচন করো</option><option value="islam">ইসলাম ধর্ম</option><option value="hinduism">হিন্দুধর্ম</option><option value="buddhism">বৌদ্ধধর্ম</option><option value="christianity">খ্রিষ্টধর্ম</option></select></section>}
  {(mcqQuery.data?.length??0)>0&&<section className={card+" flex flex-wrap items-center justify-between gap-3"}><div><h2 className="font-bold text-foreground">{event.stage===2?"MCQ Booster Test":"MCQ Practice"}</h2><p className="mt-1 text-xs text-muted-foreground">{mcqQuery.data?.length}টি MCQ {event.stage===2?`· ${event.duration_minutes} মিনিট`:"· Routine-linked question set"}</p></div><Link to="/exam/mcq" search={{s:event.subject,chapter:undefined,set:undefined,exam:undefined,routine:event.id,mode:event.stage===2?"timed":"practice",religionTrack:event.subject==="religion"?religionTrack:undefined}} className={btn}>{event.stage===2?"Start timed MCQ":"Start MCQ practice"} <ChevronRight className="h-4 w-4"/></Link></section>}
  {event.subject==="religion"&&!religionTrack?<div className={card+" text-center text-sm text-muted-foreground"}>পরীক্ষার প্রশ্ন দেখতে আগে Religion Track নির্বাচন করো।</div>:questionsQuery.isLoading?<p className="py-8 text-center text-muted-foreground">Loading questions…</p>:!questions.length?<div className={card+" text-center"}><FileText className="mx-auto h-8 w-8 text-muted-foreground"/><h2 className="mt-3 font-bold text-foreground">প্রশ্ন এখনো যুক্ত করা হয়নি</h2><p className="mt-1 text-sm text-muted-foreground">Admin এই Routine Test-এর সঙ্গে CQ প্রশ্ন যুক্ত করলে এখানে দেখা যাবে।</p></div>:<>
   {questions.map((q,index)=>{const prior=existing.get(q.id);const locked=!!prior&&(prior.status==="submitted"||prior.status==="graded");const value=answers[q.id]??(prior?.answers??{});return <article key={q.id} className={card+" space-y-4"}>
    <div className="flex items-center justify-between gap-3"><h2 className="font-display text-lg font-extrabold text-foreground">প্রশ্ন {index+1}</h2>{prior&&<span className="rounded-full bg-secondary px-3 py-1 text-[10px] font-bold text-secondary-foreground">{prior.status==="graded"?"মূল্যায়িত":prior.status==="submitted"?"জমা হয়েছে":prior.status==="returned"?"সংশোধন প্রয়োজন":"Draft"}</span>}</div>
    <div className="whitespace-pre-line break-words [overflow-wrap:anywhere] rounded-xl border border-primary/10 bg-primary/[.035] p-4 text-sm leading-7 text-foreground">{q.stem}</div>{(mediaQuery.data??[]).filter(m=>m.cq_question_id===q.id).map(m=>{const isPdf=m.object_path.toLowerCase().endsWith(".pdf");return <figure key={m.id} className="overflow-hidden rounded-xl border border-border/70 bg-muted/20">{isPdf?<div className="flex flex-wrap items-center justify-between gap-3 p-4"><div className="min-w-0"><p className="break-all text-sm font-bold text-foreground">PDF · {m.alt_text||"প্রশ্নের সংযুক্ত PDF"}</p><p className="mt-1 text-xs text-muted-foreground">PDF নতুন ট্যাবে খুলে পড়তে পারবে।</p></div><a href={m.url} target="_blank" rel="noreferrer" className={btn+" min-h-11 shrink-0"}>PDF খুলুন</a></div>:<img src={m.url} alt={m.alt_text||"প্রশ্নের সংযুক্ত চিত্র"} loading="lazy" className="mx-auto max-h-[520px] w-full object-contain"/>}<figcaption className="px-3 py-2 text-xs text-muted-foreground">{m.media_kind==="diagram"?"চিত্র / গ্রাফ":m.media_kind==="source"?"মূল প্রশ্নপত্র":m.media_kind==="table"?"টেবিল":"উদ্দীপকের ছবি"}</figcaption></figure>})}
    {q.parts.map((part,i)=>{const label=partLabel(part,i);return <div key={i} className="flex gap-3"><span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-primary/10 text-sm font-extrabold text-primary">{label}</span><div className="min-w-0 flex-1 space-y-2"><p className="text-sm font-semibold text-foreground">{part}</p><textarea disabled={locked} rows={3} value={value[label]??""} onChange={e=>setAnswer(q.id,label,e.target.value)} placeholder={`${label} অংশের উত্তর লিখো…`} aria-label={`প্রশ্ন ${index+1}, ${label} অংশের উত্তর`} className={input+" resize-y disabled:opacity-70"}/></div></div>})}
    {(submissionFilesQuery.data??[]).filter(file=>file.submission_id===prior?.id).length>0&&<div className="rounded-xl border border-border/70 p-3"><p className="mb-2 text-xs font-bold text-foreground">আগে সংরক্ষিত ফাইল</p><ul className="space-y-2">{(submissionFilesQuery.data??[]).filter(file=>file.submission_id===prior?.id).map(file=><li key={file.id} className="flex min-w-0 flex-wrap items-center justify-between gap-2 text-xs"><span className="min-w-0 flex-1 break-all text-muted-foreground">{file.file_name}</span>{!locked&&<button type="button" disabled={busy} aria-label={`ফাইল মুছুন: ${file.file_name}`} onClick={()=>void deleteAnswerFile(file)} className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-lg border border-destructive/30 px-3 font-semibold text-destructive disabled:opacity-50"><Trash2 className="h-4 w-4"/> মুছুন</button>}</li>)}</ul></div>}
    {!locked&&<div className="rounded-xl border border-dashed border-primary/25 p-4"><label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm font-bold text-foreground"><FileImage className="h-5 w-5 text-primary"/> খাতার ছবি / PDF যুক্ত করো<input className="sr-only" type="file" multiple accept=".jpg,.jpeg,.png,.webp,.pdf,image/jpeg,image/png,image/webp,application/pdf" onChange={e=>onFiles(q.id,e)}/></label><p className="mt-1 text-xs text-muted-foreground">সর্বোচ্চ ১০টি ফাইল, প্রতিটি ১০ MB। টাইপ করা উত্তর ও ফাইল একসঙ্গে জমা দেওয়া যাবে।</p>{(files[q.id]??[]).length>0&&<ul className="mt-2 space-y-1 text-xs text-muted-foreground">{files[q.id]!.map((f,i)=><li key={i}>{f.name} · {(f.size/1024/1024).toFixed(1)} MB</li>)}</ul>}</div>}
    {(prior?.published_at||prior?.status==="returned")&&<div className="rounded-xl bg-emerald-500/5 p-3"><p className="text-sm font-bold text-foreground">প্রাপ্ত নম্বর: {prior.marks??"—"}</p>{prior.part_marks&&<p className="mt-1 text-xs text-muted-foreground">ক: {prior.part_marks["ক"]??"—"} · খ: {prior.part_marks["খ"]??"—"} · গ: {prior.part_marks["গ"]??"—"} · ঘ: {prior.part_marks["ঘ"]??"—"}</p>}<p className="mt-1 whitespace-pre-wrap text-sm text-muted-foreground">{prior.feedback||"শিক্ষকের মন্তব্য নেই।"}</p></div>}
   </article>})}
   <div className="sticky bottom-[calc(76px+env(safe-area-inset-bottom))] z-20 flex flex-col-reverse gap-2 rounded-2xl border border-border bg-card/95 p-3 pb-3 shadow-xl backdrop-blur sm:bottom-2 sm:flex-row sm:justify-end"><button type="button" disabled={busy} onClick={()=>void saveAll(false)} className={btnLight+" min-h-11 w-full justify-center sm:w-auto"}><Save className="h-4 w-4"/> Draft Save</button><button type="button" disabled={busy} onClick={()=>void saveAll(true)} className={btn+" min-h-11 w-full justify-center sm:w-auto"}><Send className="h-4 w-4"/> Final Submit</button></div>
  </>}
 </main>;
}
