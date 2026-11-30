import assert from "node:assert/strict";
import {createClient} from "@supabase/supabase-js";

const url=process.env.SUPABASE_URL,anonKey=process.env.SUPABASE_ANON_KEY;
const A=process.env.TEST_STUDENT_A_ID,B=process.env.TEST_STUDENT_B_ID,event=process.env.TEST_CQ_EVENT_ID;
const storageCq=process.env.TEST_STORAGE_CQ_ID,submittedCq=process.env.TEST_SUBMITTED_CQ_ID;
const answerBucket="routine-cq-answers",mediaBucket="routine-question-media";
const png=Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/WioAAAAASUVORK5CYII=","base64");
function makeClient(){return createClient(url,anonKey,{auth:{autoRefreshToken:false,persistSession:false}});}
async function login(email){const c=makeClient();const {error}=await c.auth.signInWithPassword({email,password:process.env.TEST_PASSWORD});if(error)throw error;return c;}
const a=await login(process.env.TEST_STUDENT_A_EMAIL),b=await login(process.env.TEST_STUDENT_B_EMAIL),admin=await login(process.env.TEST_ADMIN_EMAIL),anonymous=makeClient();
async function makeDraft(c,cq){const {data,error}=await c.from("routine_cq_submissions").insert({routine_event_id:event,cq_question_id:cq,answers:{},status:"draft"}).select("id").single();if(error)throw error;return data.id;}
async function upload(c,bucket,path,body=png,type="image/png"){return c.storage.from(bucket).upload(path,body,{contentType:type,upsert:false});}
async function remove(c,bucket,path){return c.storage.from(bucket).remove([path]);}
async function deniedObjectDelete(c,bucket,path,label){await remove(c,bucket,path);const {data,error}=await admin.storage.from(bucket).download(path);assert.ok(!error&&data,label);}
async function addMeta(c,submission,path,name){const {data,error}=await c.from("routine_cq_submission_files").insert({submission_id:submission,bucket_id:answerBucket,object_path:path,file_name:name,content_type:"image/png",file_size:png.length}).select("id").single();if(error)throw error;return data.id;}
async function deniedMetaDelete(c,id,label){const {data,error}=await c.from("routine_cq_submission_files").delete().eq("id",id).select("id");assert.ok(error||!(data??[]).length,label);const {data:remaining,error:checkError}=await admin.from("routine_cq_submission_files").select("id").eq("id",id).maybeSingle();assert.equal(checkError,null);assert.ok(remaining,label+" metadata remains");}

const draftA=await makeDraft(a,storageCq),draftB=await makeDraft(b,storageCq);
const pathA=A+"/"+draftA+"/student-a.png",pathB=B+"/"+draftB+"/student-b.png";
assert.equal((await upload(a,answerBucket,pathA)).error,null,"Student A own Draft upload");
assert.equal((await upload(b,answerBucket,pathB)).error,null,"Student B own Draft upload");
const metaA=await addMeta(a,draftA,pathA,"student-a.png"),metaB=await addMeta(b,draftB,pathB,"student-b.png");
assert.equal((await a.storage.from(answerBucket).download(pathA)).error,null,"Student can download own answer");
assert.ok((await b.storage.from(answerBucket).download(pathA)).error,"Cross-user download denied");
await deniedObjectDelete(a,answerBucket,pathB,"Cross-user object deletion denied");
await deniedMetaDelete(a,metaA,"Student metadata-first deletion denied");
await deniedMetaDelete(a,metaB,"Cross-user metadata deletion denied");
assert.equal((await remove(a,answerBucket,pathA)).error,null,"Student may remove own Draft object");
const {data:removedMeta,error:removedMetaError}=await a.from("routine_cq_submission_files").delete().eq("id",metaA).eq("submission_id",draftA).select("id");
assert.equal(removedMetaError,null);assert.equal(removedMeta.length,1,"Metadata deletion allowed after Storage removal");

const orphan=A+"/"+draftA+"/partial-without-metadata.png";
assert.equal((await upload(a,answerBucket,orphan)).error,null);
assert.equal((await remove(a,answerBucket,orphan)).error,null,"Student can clean an untracked partial upload");

const returned=await makeDraft(b,submittedCq);
const returnedPath=B+"/"+returned+"/returned-answer.png";
assert.equal((await upload(b,answerBucket,returnedPath)).error,null);
const returnedMetaId=await addMeta(b,returned,returnedPath,"returned-answer.png");
const {error:returnedStatusError}=await admin.from("routine_cq_submissions").update({status:"returned"}).eq("id",returned);
assert.equal(returnedStatusError,null,"Admin can return a submission for revision");
await deniedMetaDelete(b,returnedMetaId,"Student cannot delete returned metadata before Storage removal");
assert.equal((await remove(b,answerBucket,returnedPath)).error,null,"Student can remove own returned answer object");
const {data:returnedMeta,error:returnedMetaError}=await b.from("routine_cq_submission_files").delete().eq("id",returnedMetaId).select("id");
assert.equal(returnedMetaError,null);assert.equal(returnedMeta.length,1,"Student can delete returned metadata after Storage removal");

const adminPath=A+"/"+draftA+"/admin-remove.png";
assert.equal((await upload(a,answerBucket,adminPath)).error,null);
const adminMetaId=await addMeta(a,draftA,adminPath,"admin-remove.png");
await deniedMetaDelete(admin,adminMetaId,"Admin metadata-first deletion denied");
assert.equal((await remove(admin,answerBucket,adminPath)).error,null,"Admin can remove a student's answer object");
const {data:adminDeleted,error:adminMetaError}=await admin.from("routine_cq_submission_files").delete().eq("id",adminMetaId).eq("submission_id",draftA).select("id");
assert.equal(adminMetaError,null);assert.equal(adminDeleted.length,1,"Admin metadata deletion allowed after Storage removal");

const submitted=await makeDraft(a,submittedCq);
const submittedPath=A+"/"+submitted+"/submitted.png";
assert.equal((await upload(a,answerBucket,submittedPath)).error,null);
const submittedMetaId=await addMeta(a,submitted,submittedPath,"submitted.png");
const {error:lockError}=await admin.from("routine_cq_submissions").update({status:"submitted",submitted_at:new Date().toISOString()}).eq("id",submitted);
assert.equal(lockError,null);
await deniedObjectDelete(a,answerBucket,submittedPath,"Student cannot delete submitted answer");
await deniedMetaDelete(a,submittedMetaId,"Student cannot delete submitted metadata");
assert.equal((await remove(admin,answerBucket,submittedPath)).error,null);
assert.equal((await admin.from("routine_cq_submission_files").delete().eq("id",submittedMetaId)).error,null);

const mediaPath="11111111-1111-1111-1111-111111111111/admin-media.png";
assert.equal((await upload(admin,mediaBucket,mediaPath)).error,null,"Admin may upload question media");
await deniedObjectDelete(a,mediaBucket,mediaPath,"Student cannot delete question media");
await deniedObjectDelete(anonymous,mediaBucket,mediaPath,"Anonymous cannot delete question media");
assert.equal((await remove(admin,mediaBucket,mediaPath)).error,null,"Admin may delete question media");
assert.ok((await upload(a,mediaBucket,"11111111-1111-1111-1111-111111111111/student.png")).error,"Student cannot upload question media");

assert.ok((await upload(a,answerBucket,A+"/"+draftA+"/invalid.txt",Buffer.from("plain text"),"text/plain")).error,"MIME allow-list enforced");
assert.ok((await upload(a,answerBucket,A+"/"+draftA+"/oversized.png",Buffer.alloc(10*1024*1024+1),"image/png")).error,"10 MB limit enforced");
console.log("PASS: real Storage binary API, cross-user isolation, Draft/Submitted state, Storage-first metadata deletion, partial cleanup, Admin scope, anonymous denial, MIME and size limits. owner_id is additionally asserted by pgTAP.");
