import assert from "node:assert/strict";
import {createRequire} from "node:module";
const require=createRequire(process.env.PLAYWRIGHT_ROOT+"/package.json");
const {chromium}=require("playwright");
const base=process.env.BASE_URL,password=process.env.TEST_PASSWORD;
const png=Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+j3ioAAAAASUVORK5CYII=","base64");
const browser=await chromium.launch({headless:true}),errors=[];
async function login(page,email){await page.goto(base+"/login");await page.locator("#login-identifier").fill(email);await page.locator("#login-password").fill(password);await page.getByRole("button",{name:/Login|লগইন/}).click();await page.waitForURL(/dashboard/);}
async function overflow(page,label){for(const theme of ["light","dark"]){await page.emulateMedia({colorScheme:theme});await page.evaluate(d=>document.documentElement.classList.toggle("dark",d),theme==="dark");for(const width of [320,360,375,390,412,430]){await page.setViewportSize({width,height:844});await page.waitForTimeout(70);const d=await page.evaluate(()=>({w:innerWidth,doc:document.documentElement.scrollWidth,body:document.body.scrollWidth}));assert.ok(d.doc<=d.w+1&&d.body<=d.w+1,label+" overflow "+width+"px "+theme+" "+JSON.stringify(d));}}await page.evaluate(()=>document.documentElement.classList.remove("dark"));}
try{
 const studentContext=await browser.newContext({viewport:{width:390,height:844}}),student=await studentContext.newPage();
 student.on("pageerror",e=>errors.push(e.message));await login(student,process.env.TEST_STUDENT_A_EMAIL);
 await student.goto(base+"/model-test-2027");await student.getByText(/SSC \/ Dakhil Model Test 2027/).first().waitFor();
 assert.ok(await student.locator('a[href*="/model-test-event/"]').count()>0);await overflow(student,"Student routine");
 await student.goto(base+"/model-test-event/"+process.env.TEST_CQ_EVENT_ID);
 await student.getByRole("textbox",{name:/প্রশ্ন 1, ক অংশের উত্তর/}).waitFor();await overflow(student,"Student CQ");
 await student.locator('input[type="file"][multiple]').first().setInputFiles({name:"answer-draft.png",mimeType:"image/png",buffer:png});
 await student.getByRole("button",{name:"Draft Save"}).click();await student.getByText("উত্তর Draft হিসেবে Save হয়েছে।").waitFor();
 await student.reload();await student.getByText("answer-draft.png").waitFor();
 await student.getByRole("button",{name:"Final Submit"}).click();await student.getByText("উত্তর জমা দেওয়া হয়েছে।").waitFor();

 const adminContext=await browser.newContext({viewport:{width:390,height:844}}),admin=await adminContext.newPage();
 admin.on("pageerror",e=>errors.push(e.message));await login(admin,process.env.TEST_ADMIN_EMAIL);
 await admin.goto(base+"/admin-routine");await admin.getByText("CQ Answer Review & Grading").waitFor();
 await admin.getByRole("link",{name:"answer-draft.png"}).waitFor();await overflow(admin,"Admin routine");
 await admin.getByRole("button",{name:"উত্তরপত্র মুছুন: answer-draft.png"}).click();
 await admin.getByLabel("Overall marks").fill("42");
 for(const [part,value] of [["ক",10],["খ",10],["গ",10],["ঘ",12]]) await admin.getByLabel(part+" অংশের নম্বর").fill(String(value));
 await admin.getByLabel("Teacher feedback").fill("CI verified teacher feedback");
 await admin.getByRole("button",{name:"Save & publish result"}).click();await admin.getByText("Published").waitFor();
 await student.reload();await student.getByText("প্রাপ্ত নম্বর: 42").waitFor();await student.getByText("CI verified teacher feedback").waitFor();

 await student.goto(base+"/exam/mcq?s=bangla&routine="+process.env.TEST_MCQ_EVENT_ID+"&mode=timed");
 const timer=student.getByRole("timer");await timer.waitFor();assert.match((await timer.getAttribute("aria-label"))||"",/45:00|44:59/);
 assert.equal(await student.locator(".mcq-question-card").count(),50);await overflow(student,"MCQ Booster");
 await student.locator(".mcq-option").first().click();student.once("dialog",d=>d.accept());
 await student.getByRole("button",{name:/Submit Exam|পরীক্ষা জমা দাও/}).first().click();
 await student.getByText("পরীক্ষা সম্পন্ন!").waitFor();await student.getByText("50 Questions").waitFor();
 assert.deepEqual(errors,[]);await adminContext.close();await studentContext.close();
 console.log("PASS: Student/Admin CQ workflow, persisted-file Final Submit, Admin review/delete/grading/publish, timed 50-question Booster and phone-width checks.");
}finally{await browser.close();}
