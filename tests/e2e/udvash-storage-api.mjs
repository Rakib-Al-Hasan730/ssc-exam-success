import assert from "node:assert/strict";
import {createClient} from "@supabase/supabase-js";
const url=process.env.SUPABASE_URL,key=process.env.SUPABASE_ANON_KEY;
const A=process.env.TEST_STUDENT_A_ID,B=process.env.TEST_STUDENT_B_ID,event=process.env.TEST_CQ_EVENT_ID;
const cq="11111111-1111-1111-1111-111111111111";
const png=Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+j3ioAAAAASUVORK5CYII=","base64");
async function login(email){const c=createClient(url,key,{auth:{autoRefreshToken:false,persistSession:false}});const {error}=await c.auth.signInWithPassword({email,password:process.env.TEST_PASSWORD});if(error)throw error;return c;}
const a=await login(process.env.TEST_STUDENT_A_EMAIL),b=await login(process.env.TEST_STUDENT_B_EMAIL),admin=await login(process.env.TEST_ADMIN_EMAIL);
async function makeDraft(c){const {data,error}=await c.from("routine_cq_submissions").insert({routine_event_id:event,cq_question_id:cq,answers:{},status:"draft"}).select("id").single();if(error)throw error;return data.id;}
async function upload(c,path,body=png,type="image/png"){return (await c.storage.from("routine-cq-answers").upload(path,body,{contentType:type,upsert:false})).error;}
async function remove(c,bucket,path){return c.storage.from(bucket).remove([path]);}
const draftA=await makeDraft(a),draftB=await makeDraft(b);
const untracked=A+"/"+draftA+"/partial.png";
assert.equal(await upload(a,untracked),null);
assert.equal((await a.storage.from("routine-cq-answers").download(untracked)).error,null);
assert.ok((await b.storage.from("routine-cq-answers").download(untracked)).error,"cross-student download denied");
assert.ok(await upload(b,A+"/"+draftA+"/cross-user.png"),"cross-user upload denied");
assert.equal((await remove(a,"routine-cq-answers",untracked)).error,null,"untracked partial upload can be cleaned");
const path=A+"/"+draftA+"/with-meta.png";
assert.equal(await upload(a,path),null);
const {data:meta,error:insertError}=await a.from("routine_cq_submission_files").insert({
 submission_id:draftA,bucket_id:"routine-cq-answers",object_path:path,file_name:"with-meta.png",
 content_type:"image/png",file_size:png.length
}).select("id").single();
assert.equal(insertError,null);
assert.ok((await a.from("routine_cq_submission_files").insert({
 submission_id:draftA,bucket_id:"routine-cq-answers",object_path:B+"/"+draftA+"/wrong.png",
 file_name:"wrong.png",content_type:"image/png",file_size:png.length
})).error,"metadata path mismatch denied");
assert.equal((await b.from("routine_cq_submission_files").select("id").eq("submission_id",draftA)).data.length,0);
const early=await a.from("routine_cq_submission_files").delete().eq("id",meta.id).select("id");
assert.equal(early.error,null);assert.equal(early.data.length,0,"metadata-only delete blocked while object exists");
assert.equal((await remove(a,"routine-cq-answers",path)).error,null);
const late=await a.from("routine_cq_submission_files").delete().eq("id",meta.id).select("id");
assert.equal(late.error,null);assert.equal(late.data.length,1,"metadata delete allowed after Storage API removal");
const submittedPath=A+"/"+draftA+"/submitted.png";
assert.equal(await upload(a,submittedPath),null);
const {data:submittedMeta,error:metaErr}=await a.from("routine_cq_submission_files").insert({
 submission_id:draftA,bucket_id:"routine-cq-answers",object_path:submittedPath,file_name:"submitted.png",
 content_type:"image/png",file_size:png.length
}).select("id").single();
assert.equal(metaErr,null);
const {error:statusError}=await admin.from("routine_cq_submissions").update({status:"submitted",submitted_at:new Date().toISOString()}).eq("id",draftA);
assert.equal(statusError,null);
assert.ok((await remove(a,"routine-cq-answers",submittedPath)).error,"student cannot delete submitted file");
assert.equal((await remove(admin,"routine-cq-answers",submittedPath)).error,null,"admin can delete answer object");
const adminMeta=await admin.from("routine_cq_submission_files").delete().eq("id",submittedMeta.id).select("id");
assert.equal(adminMeta.error,null);assert.equal(adminMeta.data.length,1);
const bPath=B+"/"+draftB+"/student-b.png";
assert.equal(await upload(b,bPath),null);
assert.ok((await remove(a,"routine-cq-answers",bPath)).error,"student cannot delete another student's file");
assert.equal((await remove(b,"routine-cq-answers",bPath)).error,null);
const mediaPath=cq+"/admin-media.png";
assert.equal((await admin.storage.from("routine-question-media").upload(mediaPath,png,{contentType:"image/png"})).error,null);
assert.equal((await remove(admin,"routine-question-media",mediaPath)).error,null);
assert.ok(await upload(a,A+"/"+draftA+"/invalid.txt",Buffer.from("plain text"),"text/plain"),"MIME restriction");
assert.ok(await upload(a,A+"/"+draftA+"/too-large.png",Buffer.alloc(10*1024*1024+1),"image/png"),"10 MB size restriction");
console.log("PASS: binary Storage API, owner isolation, untracked cleanup, metadata ordering, Draft/Submitted/Admin boundaries, MIME and size limits.");
