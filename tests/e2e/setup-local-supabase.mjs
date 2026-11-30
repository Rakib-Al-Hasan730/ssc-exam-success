import { appendFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
const url=process.env.SUPABASE_URL,key=process.env.SUPABASE_ANON_KEY;
if(!url||!key) throw new Error("Local Supabase public credentials are missing.");
const password="CI-only-Password-123!";
const accounts=[
 {email:"udvash-student-a@example.com",role:"student",key:"STUDENT_A"},
 {email:"udvash-student-b@example.com",role:"student",key:"STUDENT_B"},
 {email:"udvash-admin@example.com",role:"admin",key:"ADMIN"}
];
const ids={};
for(const account of accounts){
 const client=createClient(url,key,{auth:{autoRefreshToken:false,persistSession:false}});
 const {data,error}=await client.auth.signUp({email:account.email,password});
 if(error||!data.user||!data.session) throw error??new Error("Local signup did not create a session.");
 const {error:roleError}=await client.rpc("ci_assign_test_role",{_role:account.role,_token:"udvash-ci-fixture-token"});
 if(roleError) throw roleError;
 ids[account.key]=data.user.id;
 if(account.key==="STUDENT_A"){
  const {data:cq,error:cqError}=await client.from("routine_events").select("id").eq("stage",1).eq("sequence_no",1).single();
  if(cqError) throw cqError;
  const {data:mcq,error:mcqError}=await client.from("routine_events").select("id").eq("stage",2).eq("sequence_no",1).single();
  if(mcqError) throw mcqError;
  ids.CQ_EVENT=cq.id;ids.MCQ_EVENT=mcq.id;
 }
}
const env={
 TEST_PASSWORD:password,
 TEST_STUDENT_A_EMAIL:accounts[0].email,TEST_STUDENT_A_ID:ids.STUDENT_A,
 TEST_STUDENT_B_EMAIL:accounts[1].email,TEST_STUDENT_B_ID:ids.STUDENT_B,
 TEST_ADMIN_EMAIL:accounts[2].email,TEST_ADMIN_ID:ids.ADMIN,
 TEST_CQ_EVENT_ID:ids.CQ_EVENT,TEST_MCQ_EVENT_ID:ids.MCQ_EVENT,
 TEST_STORAGE_CQ_ID:"22222222-2222-2222-2222-222222222222",
 TEST_SUBMITTED_CQ_ID:"33333333-3333-3333-3333-333333333333"
};
if(process.env.GITHUB_ENV) appendFileSync(process.env.GITHUB_ENV,Object.entries(env).map(([k,v])=>k+"="+v).join("\n")+"\n");
console.log("Created isolated local Student A, Student B and Admin accounts with routine event IDs.");
