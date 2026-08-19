const {loadLocalEnv}=require('./lib/load-env');
loadLocalEnv();
const express=require('express');
const path=require('path');
const bcrypt=require('bcryptjs');
const jwt=require('jsonwebtoken');
const db=require('./lib/db');
const ml=require('./lib/ml');
const scheduling=require('./lib/scheduling');
const {assistantIntent}=require('./lib/assistant-utils');

const app=express();
const PORT=Number(process.env.PORT||5000);
const JWT_SECRET=process.env.JWT_SECRET||'careflow-local-demo-secret-change-me';
const APP_TIMEZONE=scheduling.APP_TIMEZONE;
const GEMINI_API_KEY=String(process.env.GEMINI_API_KEY||'').trim();
const GEMINI_MODEL=String(process.env.GEMINI_MODEL||'gemini-3.5-flash-lite').trim();

app.use(express.json({limit:'1mb'}));
app.use(express.static(path.join(__dirname,'public')));

function tokenFor(u){return jwt.sign({id:u.id,role:u.role,email:u.email},JWT_SECRET,{expiresIn:'7d'});}
function auth(req,res,next){
  const h=req.headers.authorization||'';
  const t=h.startsWith('Bearer ')?h.slice(7):null;
  if(!t)return res.status(401).json({error:'Authentication required'});
  try{req.user=jwt.verify(t,JWT_SECRET);next();}
  catch{return res.status(401).json({error:'Invalid or expired token'});}
}
function provider(req,res,next){if(req.user.role!=='provider')return res.status(403).json({error:'Provider access required'});next();}

const num=v=>Number(v||0);
const todayStr=()=>scheduling.todayStr();
const dateOnly=scheduling.dateOnly;
const nowMinutes=()=>scheduling.nowMinutes();
const minutesUntilAppointment=a=>scheduling.minutesUntilAppointment(a);
const formatDateTimeFromNow=m=>scheduling.formatDateTimeFromNow(m);
const fmt12=scheduling.fmt12;
const appointmentLabel=scheduling.appointmentLabel;
function selectNextAppointment(rows,preferredId){
  if(!rows?.length)return null;
  if(preferredId){const exact=rows.find(x=>String(x.id)===String(preferredId));if(exact)return exact;}
  const decorated=rows.map(a=>({a,delta:minutesUntilAppointment(a)}));
  const upcoming=decorated.filter(x=>x.delta>=-30).sort((x,y)=>x.delta-y.delta);
  if(upcoming.length)return upcoming[0].a;
  return decorated.sort((x,y)=>y.delta-x.delta)[0].a;
}
async function queueEtaForAppointment(a){
  const q=await db.queue(a.doctor_id);
  const patientsAhead=Math.max(0,num(a.serial_no)-num(q.current_token)-1);
  const scheduledIn=minutesUntilAppointment(a);
  const operational=ml.predictQueue({
    patientsAhead,
    avgConsultMin:q.avg_consult_min,
    doctorDelayMin:q.doctor_delay,
    minutesUntilStart:0,
    checkedIn:a.checked_in?1:0,
    queuePaused:q.queue_paused?1:0,
    historicalNoShowRate:.1,
    hourOfDay:Math.floor(nowMinutes()/60)
  });
  // ML estimates live queue pressure. The booked appointment is a hard lower bound when it is still in the future.
  const uncertainty=Math.max(7,Math.round(operational.metrics?.mae||12));
  const merged=scheduling.mergeScheduledAndOperational(scheduledIn,operational.minutes,uncertainty);
  const {finalMinutes,lower,upper,arrivalIn}=merged;
  return {
    appointment:a,
    queue:q,
    patientsAhead,
    scheduledIn,
    scheduledTime:`${dateOnly(a.appointment_date)} ${fmt12(a.appointment_time)}`,
    operationalMinutes:operational.minutes,
    minutes:finalMinutes,
    lower,
    upper,
    confidence:operational.confidence,
    model:operational.model,
    metrics:operational.metrics,
    expectedConsultation:formatDateTimeFromNow(finalMinutes),
    recommendedArrival:arrivalIn<=5?'Now':formatDateTimeFromNow(arrivalIn),
    explanation:[
      `Booked appointment: ${appointmentLabel(a)}`,
      `${patientsAhead} active patient(s) ahead`,
      `${q.avg_consult_min}-minute adaptive consultation average`,
      `${q.doctor_delay}-minute recorded doctor delay`,
      q.queue_paused?'Queue is temporarily paused':'Queue is active',
      scheduledIn>0?'The prediction will not move earlier than your booked appointment time':'Your booked time has arrived/passed, so live queue pressure drives the ETA',
      a.checked_in?'Patient is checked in':'Patient has not checked in yet'
    ]
  };
}

app.get('/api/health',async(req,res)=>{let dbHealth={ok:false};try{dbHealth=await db.ping();}catch(e){return res.status(503).json({ok:false,service:'CareFlow AI',database:db.isPostgres?'postgres':'memory-demo',databaseError:e.message});}res.json({
  ok:true,
  service:'CareFlow AI',
  database:db.isPostgres?'postgres':'memory-demo',
  persistence:db.isPostgres?'persistent':'temporary-demo',
  timezone:APP_TIMEZONE,
  assistant:GEMINI_API_KEY?`Gemini (${GEMINI_MODEL}) + local grounded fallback`:'Local grounded assistant (add GEMINI_API_KEY for open-ended conversation)',
  models:{symptom:'Multinomial Naive Bayes',queue:'Random Forest Regressor',labETA:'Random Forest Regressor',careSlot:'Logistic Regression'},
  databaseHealth:dbHealth
});});
const cleanText=(v,max=120)=>String(v||'').trim().slice(0,max);
const validEmail=e=>/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(e||'').trim());
app.post('/api/auth/login',async(req,res)=>{const email=cleanText(req.body?.email,180).toLowerCase(),password=String(req.body?.password||'');const u=await db.getUserByEmail(email);if(!u||!(await bcrypt.compare(password,u.password_hash)))return res.status(401).json({error:'Invalid email or password'});const safe=await db.getUser(u.id);res.json({token:tokenFor(u),user:safe});});
app.post('/api/auth/register',async(req,res)=>{
  const name=cleanText(req.body?.name,100),email=cleanText(req.body?.email,180).toLowerCase(),password=String(req.body?.password||'');
  if(name.length<2||!validEmail(email)||password.length<8)return res.status(400).json({error:'Name, valid email and password (8+ characters) are required'});
  if(await db.getUserByEmail(email))return res.status(409).json({error:'An account with this email already exists'});
  const ageRaw=Number(req.body?.age);const profile={
    phone:cleanText(req.body?.phone,30),age:Number.isFinite(ageRaw)&&ageRaw>0&&ageRaw<130?ageRaw:null,
    gender:cleanText(req.body?.gender,30),bloodGroup:cleanText(req.body?.bloodGroup,10),location:cleanText(req.body?.location,120),emergencyContact:cleanText(req.body?.emergencyContact,80)
  };
  const u=await db.createUser({name,email,password_hash:await bcrypt.hash(password,12),profile});
  res.status(201).json({token:tokenFor(u),user:u});
});
app.get('/api/me',auth,async(req,res)=>res.json(await db.getUser(req.user.id)));
app.patch('/api/me',auth,async(req,res)=>{
  const ageRaw=Number(req.body?.age);const profile={};
  for(const [key,max] of [['phone',30],['gender',30],['bloodGroup',10],['location',120],['emergencyContact',80]])if(req.body?.[key]!==undefined)profile[key]=cleanText(req.body[key],max);
  if(req.body?.age!==undefined)profile.age=Number.isFinite(ageRaw)&&ageRaw>0&&ageRaw<130?ageRaw:null;
  const updated=await db.updateUserProfile(req.user.id,{name:cleanText(req.body?.name,100),profile});
  if(!updated)return res.status(404).json({error:'User not found'});
  res.json(updated);
});
app.get('/api/models/metrics',(req,res)=>res.json(ml.metrics));

app.get('/api/doctors',auth,async(req,res)=>res.json(await db.doctors({specialty:req.query.specialty||'',query:req.query.q||''})));
app.get('/api/doctors/:id',auth,async(req,res)=>{const d=await db.doctor(req.params.id);if(!d)return res.status(404).json({error:'Doctor not found'});res.json(d);});
app.post('/api/symptoms/analyze',auth,async(req,res)=>{const text=String(req.body?.text||'').trim().slice(0,1200);if(text.length<3)return res.status(400).json({error:'Please describe your symptoms'});const analysis=ml.analyzeSymptoms(text);const doctors=(await db.doctors({specialty:analysis.specialty})).slice(0,4);try{await db.addHealthRecord(req.user.id,{kind:'Symptom Check',title:`${analysis.specialty} care routing`,details:`Symptoms: ${text.slice(0,260)} | Urgency: ${analysis.urgency}`,date:todayStr()});}catch{}res.json({...analysis,doctors});});

app.get('/api/appointments',auth,async(req,res)=>{
  const rows=await db.appointments(req.user.id);
  const out=rows.map(a=>({...a,appointment_date:dateOnly(a.appointment_date),minutes_until:minutesUntilAppointment(a)})).sort((a,b)=>{
    const af=a.minutes_until>=-30?a.minutes_until:Number.MAX_SAFE_INTEGER+a.minutes_until;
    const bf=b.minutes_until>=-30?b.minutes_until:Number.MAX_SAFE_INTEGER+b.minutes_until;
    return af-bf;
  });
  res.json(out);
});
app.get('/api/appointments/next',auth,async(req,res)=>{const rows=await db.appointments(req.user.id);const a=selectNextAppointment(rows,req.query.id);res.json(a?{...a,appointment_date:dateOnly(a.appointment_date),minutes_until:minutesUntilAppointment(a)}:null);});
app.post('/api/appointments',auth,async(req,res)=>{
  if(!req.body?.doctor_id||!req.body?.date||!req.body?.time)return res.status(400).json({error:'Doctor, date and time are required'});
  const tentative={appointment_date:req.body.date,appointment_time:req.body.time};
  if(minutesUntilAppointment(tentative)<-1)return res.status(400).json({error:'That appointment time has already passed. Please choose a future slot.'});
  const created=await db.createAppointment(req.user.id,req.body);
  try{await db.addHealthRecord(req.user.id,{kind:'Appointment',title:`Appointment with ${created.doctor_name}`,details:`${created.specialty} • Token #${created.serial_no} • ${dateOnly(created.appointment_date)} ${fmt12(created.appointment_time)}`,date:dateOnly(created.appointment_date)});}catch{}
  res.json({...created,appointment_date:dateOnly(created.appointment_date)});
});
app.get('/api/queue/eta/:appointmentId',auth,async(req,res)=>{const a=await db.appointment(req.params.appointmentId,req.user.id);if(!a)return res.status(404).json({error:'Appointment not found'});res.json(await queueEtaForAppointment(a));});

app.get('/api/labs/tests',auth,async(req,res)=>res.json(await db.tests()));
async function rankedLabOffers(test){
  let offers=await db.labOffers(test||undefined);const hour=Math.floor(nowMinutes()/60);
  return offers.map(o=>{const pred=ml.predictLab({samplesAhead:o.samples_ahead,machinesAvailable:o.machines_available,testComplexity:o.complexity,urgentPriority:0,staffOnDuty:o.staff_on_duty,hourOfDay:hour});return {...o,predictedMinutes:pred.minutes,predictedWindow:pred.window,score:+((Number(o.rating)*20)-(Number(o.price)/100)-(pred.minutes/12)-(Number(o.distance)*2)).toFixed(1)};}).sort((a,b)=>b.score-a.score);
}
app.get('/api/labs/compare',auth,async(req,res)=>res.json(await rankedLabOffers(req.query.test||'')));
app.get('/api/reports',auth,async(req,res)=>res.json(await db.reports(req.user.id)));
app.get('/api/payments',auth,async(req,res)=>{const rows=await db.payments(req.user.id);const total=rows.reduce((s,x)=>s+num(x.amount),0),paid=rows.filter(x=>String(x.status).toLowerCase()==='paid').reduce((s,x)=>s+num(x.amount),0);res.json({items:rows,total,paid,due:total-paid});});
app.get('/api/care-plan',auth,async(req,res)=>res.json(await db.carePlan(req.user.id)));
app.get('/api/health-records',auth,async(req,res)=>res.json(await db.healthRecords(req.user.id)));

app.get('/api/dashboard',auth,async(req,res)=>{
  const [u,appts,reports,payments,care]=await Promise.all([db.getUser(req.user.id),db.appointments(req.user.id),db.reports(req.user.id),db.payments(req.user.id),db.carePlan(req.user.id)]);
  const next=selectNextAppointment(appts);let eta=null;if(next){try{eta=await queueEtaForAppointment(next);}catch{}}
  res.json({user:u,summary:{sleepScore:u.profile?.sleepScore??null,steps:u.profile?.steps??null,heartRate:u.profile?.heartRate??null,appointments:appts.length,reports:reports.length,paid:payments.filter(x=>String(x.status).toLowerCase()==='paid').reduce((s,x)=>s+num(x.amount),0)},nextAppointment:next?{...next,appointment_date:dateOnly(next.appointment_date)}:null,queueETA:eta,latestReport:reports[0]||null,carePlan:care});
});

function textIncludesAny(t,arr){return arr.some(x=>t.includes(String(x).toLowerCase()));}
function reportValuesText(r){
  const vals=r?.values&&typeof r.values==='object'?Object.entries(r.values):[];
  if(!vals.length)return '';
  return vals.slice(0,6).map(([k,v])=>`${k}: ${v.value}${v.unit?` ${v.unit}`:''}${v.range?` (reference ${v.range})`:''}`).join('; ');
}
async function assistantContext(userId){
  const [u,appts,reports,payments,care,records,tests]=await Promise.all([db.getUser(userId),db.appointments(userId),db.reports(userId),db.payments(userId),db.carePlan(userId),db.healthRecords(userId),db.tests()]);
  const next=selectNextAppointment(appts);let eta=null;if(next){try{eta=await queueEtaForAppointment(next);}catch{}}
  const total=payments.reduce((s,x)=>s+num(x.amount),0),paid=payments.filter(x=>String(x.status).toLowerCase()==='paid').reduce((s,x)=>s+num(x.amount),0);
  return {user:u,appointments:appts,nextAppointment:next,eta,reports,payments:{items:payments,total,paid,due:total-paid},care,records,tests};
}
async function localAssistantAnswer(msg,intent,ctx){
  const t=msg.toLowerCase();let answer='',cards=[];
  if(intent==='greeting')answer=`Hi ${ctx.user.name.split(' ')[0]}! 👋 Ask me about your symptoms, doctors, appointment, queue ETA, lab tests, reports, bills or care plan.`;
  else if(intent==='capabilities')answer='I can use your CareFlow data to answer questions about symptom-to-specialist guidance, doctor profiles, booked appointments, live queue ETA, lab price/turnaround comparisons, reports, treatment costs, care goals and health records. I do not provide a definitive diagnosis or invent prescriptions.';
  else if(intent==='symptom'){
    const a=ml.analyzeSymptoms(msg),ds=(await db.doctors({specialty:a.specialty})).slice(0,3);
    const urgent=a.urgency==='Emergency'?' Because this includes an emergency warning pattern, seek urgent in-person/emergency assessment now.':'';
    answer=`From the symptoms you described, CareFlow routes you to ${a.specialty} with ${a.urgency.toLowerCase()} priority. Possible causes to discuss with a clinician include ${a.possibleCauses.slice(0,3).join(', ')}.${urgent} This is care-navigation support, not a diagnosis.`;
    cards=ds.map(d=>({type:'doctor',...d}));
  } else if(intent==='queue'){
    if(!ctx.nextAppointment)answer='You do not have an upcoming appointment to track. Book a doctor first, then I can calculate your token, patients ahead, expected consultation and recommended arrival time.';
    else {const e=ctx.eta,a=ctx.nextAppointment;answer=`You are tracking ${a.doctor_name} (${a.specialty}) on ${appointmentLabel(a)}. Your token is #${a.serial_no}; ${e.patientsAhead} patient(s) are currently ahead. Estimated consultation: ${e.expectedConsultation}. Recommended arrival: ${e.recommendedArrival}. The live queue-only pressure is about ${e.operationalMinutes} min, and the system will never move your ETA earlier than the booked time while that time is still in the future.`;}
  } else if(intent==='appointment'){
    if(!ctx.nextAppointment)answer='No upcoming appointment is booked. I can help you choose a specialist and then you can book from the Appointments page.';
    else {const a=ctx.nextAppointment;answer=`Your next appointment is with ${a.doctor_name}, ${a.title||''} (${a.specialty}) at ${a.hospital}, ${a.chamber||'OPD'}. Date/time: ${appointmentLabel(a)}. Token: #${a.serial_no}. For the best arrival estimate, open Queue Tracker.`;}
  } else if(intent==='report'){
    if(!ctx.reports.length)answer='There is no report stored in your CareFlow profile yet.';
    else {let r=ctx.reports[0];const found=ctx.reports.find(x=>textIncludesAny(t,[x.type,'cbc','vitamin d','lft'].filter(Boolean))&&t.includes(String(x.type).toLowerCase().split(' ')[0].toLowerCase()));if(found)r=found;answer=`${r.type} (${dateOnly(r.date)}): ${r.summary}${reportValuesText(r)?` Values: ${reportValuesText(r)}.`:''} I can explain what these values generally mean, but the final clinical interpretation belongs to a qualified clinician.`;}
  } else if(intent==='payment') answer=`Your recorded treatment cost is ৳${ctx.payments.total}. Paid: ৳${ctx.payments.paid}. Due: ৳${ctx.payments.due}. ${ctx.payments.items.length?`Latest entries: ${ctx.payments.items.slice(0,3).map(x=>`${x.category} ৳${x.amount} (${x.status})`).join(', ')}.`:''}`;
  else if(intent==='lab'){
    let test=ctx.tests.find(x=>t.includes(x.toLowerCase()))||ctx.tests.find(x=>/cbc/.test(t)&&x.toLowerCase().includes('blood count'))||ctx.tests.find(x=>/vitamin d/.test(t)&&x.toLowerCase().includes('vitamin d'))||ctx.tests[0];
    const offers=(await rankedLabOffers(test)).slice(0,3);
    answer=`For ${test}, the best current demo options are ${offers.map(o=>`${o.lab_name}: ৳${o.price}, ★${o.rating}, predicted turnaround ~${o.predictedMinutes} min`).join('; ')}. Ranking combines price, rating, distance and predicted turnaround; it is not a medical-quality certification.`;
    cards=offers.map(x=>({type:'lab',...x}));
  } else if(intent==='doctor'){
    const all=await db.doctors({});
    const specialties=[...new Set(all.map(x=>x.specialty))];
    const wantedSpecialty=specialties.find(s=>t.includes(s.toLowerCase()));
    const wantedTitle=/department head|head of|বিভাগীয় প্রধান|বিভাগীয় প্রধান/.test(t)?'Department Head':/assistant professor|অ্যাসিস্ট্যান্ট প্রফেসর/.test(t)?'Assistant Professor':/associate professor|অ্যাসোসিয়েট প্রফেসর|অ্যাসোসিয়েট প্রফেসর/.test(t)?'Associate Professor':/professor|প্রফেসর/.test(t)?'Professor':null;
    let ds=all.filter(d=>(!wantedSpecialty||d.specialty===wantedSpecialty)&&(!wantedTitle||String(d.title).toLowerCase().includes(wantedTitle.toLowerCase())));
    const named=all.find(d=>t.includes(d.name.toLowerCase().replace(/^dr\.\s*/,''))||t.includes(d.name.toLowerCase())); if(named)ds=[named];
    if(!ds.length)ds=all.slice(0,3); else ds=ds.sort((a,b)=>b.rating-a.rating).slice(0,3);
    answer=`I found ${ds.length} relevant doctor option(s): ${ds.map(d=>`${d.name} — ${d.title}, ${d.specialty}, ${d.hospital} (${d.chamber}), fee ৳${d.fee}, availability ${d.available}`).join('; ')}. I can rank by specialty, designation, experience, availability and rating, but I do not claim one doctor is universally “best”.`;
    cards=ds.map(d=>({type:'doctor',...d}));
  } else if(intent==='care') answer=ctx.care.length?`Your current care goals are: ${ctx.care.map(x=>`${x.title} — ${x.goal} (${x.progress}% complete)`).join('; ')}. These are supportive wellness goals, not treatment prescriptions.`:'No care-plan goals are stored yet.';
  else if(intent==='records') answer=ctx.records.length?`Your recent CareFlow records: ${ctx.records.slice(0,5).map(x=>`${x.date}: ${x.kind} — ${x.title}`).join('; ')}.`:'No health-record timeline entries are stored yet.';
  else if(intent==='overview') {
    const a=ctx.nextAppointment,r=ctx.reports[0];
    answer=`${ctx.user.name}, your CareFlow profile has ${ctx.appointments.length} appointment(s), ${ctx.reports.length} report(s), and ৳${ctx.payments.due} due. ${a?`Next tracked visit: ${a.doctor_name} on ${appointmentLabel(a)}${ctx.eta?`, estimated consultation ${ctx.eta.expectedConsultation}`:''}. `:''}${r?`Latest report: ${r.type} — ${r.summary} `:''}Ask a specific question and I will use the relevant part of your profile.`;
  } else {
    answer=`I understood your question: “${msg}”. In local grounded mode I can answer from your CareFlow symptoms, doctors, appointments, queue, labs, reports, billing, care plan and records. For fully open-ended conversation, configure GEMINI_API_KEY; I will still keep patient-specific facts grounded in CareFlow.`;
  }
  return {answer,cards};
}
function compactContextForLLM(ctx){
  return {
    patient:{name:ctx.user.name,profile:ctx.user.profile},
    nextAppointment:ctx.nextAppointment?{doctor:ctx.nextAppointment.doctor_name,title:ctx.nextAppointment.title,specialty:ctx.nextAppointment.specialty,hospital:ctx.nextAppointment.hospital,chamber:ctx.nextAppointment.chamber,date:dateOnly(ctx.nextAppointment.appointment_date),time:String(ctx.nextAppointment.appointment_time).slice(0,5),token:ctx.nextAppointment.serial_no}:null,
    queueETA:ctx.eta?{patientsAhead:ctx.eta.patientsAhead,expectedConsultation:ctx.eta.expectedConsultation,recommendedArrival:ctx.eta.recommendedArrival,doctorDelay:ctx.eta.queue.doctor_delay,avgConsultMin:ctx.eta.queue.avg_consult_min}:null,
    reports:ctx.reports.slice(0,4).map(r=>({type:r.type,date:dateOnly(r.date),summary:r.summary,values:r.values})),
    payments:{total:ctx.payments.total,paid:ctx.payments.paid,due:ctx.payments.due},
    carePlan:ctx.care.slice(0,6),
    recentRecords:ctx.records.slice(0,6),
    availableLabTests:ctx.tests
  };
}
async function geminiAssistantAnswer(message,history,ctx){
  if(!GEMINI_API_KEY)return null;
  const cleanHistory=Array.isArray(history)?history.slice(-10).filter(x=>x&&['user','ai','model'].includes(x.role)&&String(x.text||'').trim()).map(x=>({role:x.role==='user'?'user':'model',parts:[{text:String(x.text).slice(0,1800)}]})):[];
  if(!cleanHistory.length||cleanHistory[cleanHistory.length-1].role!=='user'||cleanHistory[cleanHistory.length-1].parts[0].text!==message)cleanHistory.push({role:'user',parts:[{text:message}]});
  const system=`You are CareFlow AI Assistant, a concise bilingual (Bangla/English) healthcare navigation assistant. Answer in the same language as the user's latest message.\nUse the supplied CareFlow patient context as the source of truth for patient-specific facts such as appointments, queue time, doctors, reports, lab tests, costs and care goals. Never invent missing patient data, doctor contacts, prices, diagnoses or prescriptions.\nFor symptoms: provide possible categories/causes only as educational context, state that it is not a diagnosis, recommend an appropriate specialty/urgency, and escalate obvious emergency red flags. Never prescribe medication or dosage.\nFor appointment/queue questions: preserve the booked date/time and never claim an ETA earlier than a future booked appointment.\nKeep answers useful and specific, usually 2-6 short sentences.\nPATIENT CONTEXT JSON:\n${JSON.stringify(compactContextForLLM(ctx))}`;
  const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),12000);
  try{
    const r=await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(GEMINI_MODEL)}:generateContent`,{method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':GEMINI_API_KEY},signal:controller.signal,body:JSON.stringify({system_instruction:{parts:[{text:system}]},contents:cleanHistory,generationConfig:{temperature:.25,maxOutputTokens:500}})});
    if(!r.ok)throw new Error(`Gemini ${r.status}`);
    const data=await r.json();
    const text=(data.candidates?.[0]?.content?.parts||[]).map(x=>x.text||'').join('').trim();
    return text||null;
  }catch(e){console.warn('Gemini assistant fallback:',e.message);return null;}finally{clearTimeout(timer);}
}
app.post('/api/assistant',auth,async(req,res)=>{
  const msg=String(req.body?.message||'').trim();if(!msg)return res.status(400).json({error:'Message is required'});
  const intent=assistantIntent(msg),ctx=await assistantContext(req.user.id);
  const local=await localAssistantAnswer(msg,intent,ctx);
  const cloud=await geminiAssistantAnswer(msg,req.body?.history,ctx);
  res.json({intent,answer:cloud||local.answer,cards:local.cards,mode:cloud?'gemini-grounded':'local-grounded',disclaimer:'CareFlow provides decision support and general information, not a medical diagnosis or prescription.'});
});

app.get('/api/provider/queue',auth,provider,async(req,res)=>{const doctors=await db.doctors({});const rows=[];for(const d of doctors.slice(0,6))rows.push({doctor:d,queue:await db.queue(d.id)});res.json(rows);});
app.patch('/api/provider/queue/:doctorId',auth,provider,async(req,res)=>{const patch={};for(const k of ['current_token','doctor_delay','avg_consult_min','queue_paused'])if(req.body[k]!==undefined)patch[k]=req.body[k];res.json(await db.updateQueue(Number(req.params.doctorId),patch));});

app.use((req,res)=>res.sendFile(path.join(__dirname,'public','index.html')));
(async()=>{try{await db.init();const health=await db.ping();app.listen(PORT,'0.0.0.0',()=>console.log(`CareFlow AI running on http://0.0.0.0:${PORT} (${db.isPostgres?'PostgreSQL persistent':'memory demo'})`,health));}catch(e){console.error('Startup failed',e);process.exit(1);}})();
