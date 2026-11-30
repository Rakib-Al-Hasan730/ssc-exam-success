import assert from "node:assert/strict";
import {createRequire} from "node:module";
const require=createRequire(process.env.PLAYWRIGHT_ROOT+"/package.json");
const {chromium}=require("playwright");
const axeModule=require("@axe-core/playwright");
const AxeBuilder=axeModule.default??axeModule;
const base=process.env.BASE_URL,password=process.env.TEST_PASSWORD;
const png=Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1L0EQVR42mP8/x8AAwMCAO+j3ioAAAAASUVORK5CYII=","base64");
const browser=await chromium.launch({headless:true}),errors=[];
async function login(page,email){await page.goto(base+"/login");await page.locator("#login-identifier").fill(email);await page.locator("#login-password").fill(password);await page.getByRole("button",{name:/Login|লগইন/}).click();await page.waitForURL(/dashboard/);}
async function overflow(page,label){for(const theme of ["light","dark"]){await page.emulateMedia({colorScheme:theme});await page.evaluate(d=>document.documentElement.classList.toggle("dark",d),theme==="dark");for(const width of [320,360,375,390,412,430]){await page.setViewportSize({width,height:844});await page.waitForTimeout(70);const d=await page.evaluate(()=>({w:innerWidth,doc:document.documentElement.scrollWidth,body:document.body.scrollWidth}));assert.ok(d.doc<=d.w+1&&d.body<=d.w+1,label+" overflow "+width+"px "+theme+" "+JSON.stringify(d));}}await page.evaluate(()=>document.documentElement.classList.remove("dark"));}
async function axeCritical(page,label){const result=await new AxeBuilder({page}).analyze();const critical=result.violations.filter(v=>v.impact==="critical");assert.deepEqual(critical.map(v=>v.id),[],label+" critical axe violations");}
async function touchTarget(locator,label){const box=await locator.boundingBox();assert.ok(box&&box.height>=44,label+" target below 44px");}
try{
 const studentContext=await browser.newContext({viewport:{width:390,height:844}}),student=await studentContext.newPage();
 student.on("pageerror",e=>errors.push(e.message));await login(student,process.env.TEST_STUDENT_A_EMAIL);
 await student.goto(base+"/model-test-2027");await student.getByText(/SSC \/ Dakhil Model Test 2027/).first().waitFor();
 assert.ok(await student.locator('a[href*="/model-test-event/"]').count()>0);await axeCritical(student,"Student routine");await overflow(student,"Student routine");
 await student.goto(base+"/admin-routine");await student.getByRole("heading",{name:/Admins only|শুধু অ্যাডমিনদের জন্য/}).waitFor();
 assert.equal(await student.getByRole("heading",{name:"Routine & Question Manager"}).count(),0,"Student must not see the Admin routine manager");
 await student.goto(base+"/model-test-event/"+process.env.TEST_CQ_EVENT_ID);
 const answer=student.getByRole("textbox",{name:/প্রশ্ন 1, ক অংশের উত্তর/});await answer.waitFor();
 await axeCritical(student,"Student CQ");
 await touchTarget(student.getByRole("button",{name:"Final Submit"}),"Student Final Submit");
 await overflow(student,"Student CQ");
 await student.locator('input[type="file"][multiple]').first().setInputFiles({name:"answer-draft.png",mimeType:"image/png",buffer:png});
 const draftSave=student.getByRole("button",{name:"Draft Save"});await touchTarget(draftSave,"Student Draft Save");await draftSave.click();
 await student.getByText("উত্তর Draft হিসেবে Save হয়েছে।").waitFor();
 await student.reload();await student.getByText("answer-draft.png").waitFor();
 const studentDelete=student.getByRole("button",{name:"ফাইল মুছুন: answer-draft.png"});await touchTarget(studentDelete,"Student attachment delete");await studentDelete.click();
 await student.getByText("সংযুক্ত ফাইল মুছে ফেলা হয়েছে।").waitFor();
 await student.locator('input[type="file"][multiple]').first().setInputFiles({name:"answer-draft.png",mimeType:"image/png",buffer:png});
 await student.getByRole("button",{name:"Draft Save"}).click();await student.getByText("উত্তর Draft হিসেবে Save হয়েছে।").waitFor();
 await student.reload();await student.getByText("answer-draft.png").waitFor();
 await student.getByRole("button",{name:"Final Submit"}).click();await student.getByText("উত্তর জমা দেওয়া হয়েছে।").waitFor();

 const adminContext=await browser.newContext({viewport:{width:390,height:844}}),admin=await adminContext.newPage();
 admin.on("pageerror",e=>errors.push(e.message));await login(admin,process.env.TEST_ADMIN_EMAIL);
 await admin.goto(base+"/admin-routine");await admin.getByText("CQ Answer Review & Grading").waitFor();
 await axeCritical(admin,"Admin routine");
 await admin.getByRole("link",{name:"answer-draft.png"}).waitFor();await overflow(admin,"Admin routine");
 await admin.getByRole("button",{name:"উত্তরপত্র মুছুন: answer-draft.png"}).click();
 await admin.getByLabel("Overall marks").fill("8");
 for(const part of ["ক","খ","গ","ঘ"]) await admin.getByLabel(part+" অংশের নম্বর").fill("2");
 await admin.getByLabel("Teacher feedback").fill("CI verified teacher feedback");
 const publish=admin.getByRole("button",{name:"Save & publish result"});await touchTarget(publish,"Admin publish result");
 await publish.click();await admin.getByText("Published").waitFor();
 await student.reload();await student.getByText("প্রাপ্ত নম্বর: 8").waitFor();await student.getByText("CI verified teacher feedback").waitFor();

 await student.goto(base+"/exam/mcq?s=bangla&routine="+process.env.TEST_MCQ_EVENT_ID+"&mode=timed");
 const timer=student.getByRole("timer");await timer.waitFor();assert.match((await timer.getAttribute("aria-label"))||"",/45:00|44:59/);
 assert.equal(await student.locator(".mcq-question-card").count(),50);await axeCritical(student,"MCQ Booster");await overflow(student,"MCQ Booster");
 await touchTarget(student.locator(".mcq-option").first(),"Booster answer option");
 const submit=student.getByRole("button",{name:/Submit Exam|পরীক্ষা জমা দাও/}).first();await touchTarget(submit,"Booster submit");
 await student.locator(".mcq-option").first().click();student.once("dialog",d=>d.accept());await submit.click();
 await student.getByText("পরীক্ষা সম্পন্ন!").waitFor();await student.getByText("50 Questions").waitFor();

 await student.clock.install();
 await student.goto(base+"/exam/mcq?s=bangla&routine="+process.env.TEST_MCQ_EVENT_ID+"&mode=timed");
 await student.getByRole("timer").waitFor();await student.clock.runFor(45*60*1000);
 await student.getByText("পরীক্ষা সম্পন্ন!").waitFor({timeout:30000});await student.getByText("50 Questions").waitFor();

 assert.deepEqual(errors,[]);await adminContext.close();await studentContext.close();
 console.log("PASS: Student/Admin CQ workflow, persisted-file Final Submit, Admin review/delete/grading/publish, Booster manual/timer results, axe critical scan and phone viewport/touch checks.");
}finally{await browser.close();}
