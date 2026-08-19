const {Pool}=require('pg');
const bcrypt=require('bcryptjs');
const seed=require('./seed');

const usePg=!!process.env.DATABASE_URL;
const requireDatabase=String(process.env.REQUIRE_DATABASE||'').toLowerCase()==='true';
let pool=null;
let memory=null;
const DEMO_PASSWORD='demo1234';
const APP_TIMEZONE=process.env.APP_TIMEZONE||'Asia/Dhaka';

const normEmail=v=>String(v||'').trim().toLowerCase();
function localToday(now=new Date()){return new Intl.DateTimeFormat('en-CA',{timeZone:APP_TIMEZONE,year:'numeric',month:'2-digit',day:'2-digit'}).format(now);}
function demoAppointmentSlot(){const now=new Date();const parts=new Intl.DateTimeFormat('en-GB',{timeZone:APP_TIMEZONE,hour:'2-digit',minute:'2-digit',hour12:false}).formatToParts(now);const mins=Number(parts.find(x=>x.type==='hour').value)*60+Number(parts.find(x=>x.type==='minute').value);if(mins<19*60){return {date:localToday(now),time:'19:30'};}const tomorrow=new Date(now.getTime()+86400000);return {date:localToday(tomorrow),time:'18:30'};}

async function init(){
  if(!usePg&&requireDatabase)throw new Error('DATABASE_URL is required because REQUIRE_DATABASE=true');
  if(usePg){
    pool=new Pool({
      connectionString:process.env.DATABASE_URL,
      ssl:process.env.NODE_ENV==='production'?{rejectUnauthorized:false}:false,
      max:Number(process.env.PG_POOL_MAX||10),
      idleTimeoutMillis:30000,
      connectionTimeoutMillis:10000
    });
    await initPg();
  }else await initMemory();
}

async function initMemory(){
  const patient={id:1,...seed.patient,email:normEmail(seed.patient.email),password_hash:await bcrypt.hash(DEMO_PASSWORD,10)};
  const provider={id:2,...seed.provider,email:normEmail(seed.provider.email),password_hash:await bcrypt.hash(DEMO_PASSWORD,10)};
  const demoSlot=demoAppointmentSlot();
  memory={
    users:[patient,provider],
    doctors:seed.doctors.map(x=>({...x})),
    labs:seed.labs.map(x=>({...x})),
    labOffers:seed.labOffers.map((x,i)=>({id:i+1,test_name:x[0],lab_id:x[1],price:x[2],samples_ahead:x[3],machines_available:x[4],complexity:x[5],staff_on_duty:x[6]})),
    appointments:[{id:1,user_id:1,doctor_id:1,appointment_date:demoSlot.date,appointment_time:demoSlot.time,serial_no:20,status:'Confirmed',checked_in:true,created_at:new Date().toISOString()}],
    providerQueue:[{doctor_id:1,current_token:13,doctor_delay:10,avg_consult_min:10,queue_paused:false}],
    reports:seed.reports.map((x,i)=>({id:i+1,user_id:1,...x})),
    payments:seed.payments.map((x,i)=>({id:i+1,user_id:1,...x})),
    carePlan:seed.carePlan.map((x,i)=>({id:i+1,user_id:1,...x})),
    healthRecords:seed.healthRecords.map((x,i)=>({id:i+1,user_id:1,...x}))
  };
}

async function initPg(){
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users(
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'patient',
      profile JSONB NOT NULL DEFAULT '{}'::jsonb,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    ALTER TABLE users ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT NOW();
    ALTER TABLE users ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

    CREATE TABLE IF NOT EXISTS doctors(id INT PRIMARY KEY,name TEXT,specialty TEXT,title TEXT,hospital TEXT,chamber TEXT,location TEXT,rating NUMERIC,reviews INT,experience INT,fee INT,available TEXT,bio TEXT);
    CREATE TABLE IF NOT EXISTS appointments(id SERIAL PRIMARY KEY,user_id INT REFERENCES users(id) ON DELETE CASCADE,doctor_id INT REFERENCES doctors(id),appointment_date DATE,appointment_time TIME,serial_no INT,status TEXT,checked_in BOOLEAN DEFAULT false,created_at TIMESTAMPTZ DEFAULT NOW());
    CREATE TABLE IF NOT EXISTS provider_queue(doctor_id INT PRIMARY KEY REFERENCES doctors(id),current_token INT DEFAULT 0,doctor_delay INT DEFAULT 0,avg_consult_min INT DEFAULT 10,queue_paused BOOLEAN DEFAULT false);
    CREATE TABLE IF NOT EXISTS labs(id INT PRIMARY KEY,name TEXT,rating NUMERIC,distance NUMERIC,location TEXT,home_collection BOOLEAN);
    CREATE TABLE IF NOT EXISTS lab_offers(id SERIAL PRIMARY KEY,test_name TEXT,lab_id INT REFERENCES labs(id),price INT,samples_ahead INT,machines_available INT,complexity INT,staff_on_duty INT);
    CREATE TABLE IF NOT EXISTS reports(id SERIAL PRIMARY KEY,user_id INT REFERENCES users(id) ON DELETE CASCADE,type TEXT,date DATE,status TEXT,summary TEXT,values JSONB);
    CREATE TABLE IF NOT EXISTS payments(id SERIAL PRIMARY KEY,user_id INT REFERENCES users(id) ON DELETE CASCADE,category TEXT,amount INT,status TEXT,date DATE);
    CREATE TABLE IF NOT EXISTS care_plan(id SERIAL PRIMARY KEY,user_id INT REFERENCES users(id) ON DELETE CASCADE,title TEXT,goal TEXT,progress INT,status TEXT);
    CREATE TABLE IF NOT EXISTS health_records(id SERIAL PRIMARY KEY,user_id INT REFERENCES users(id) ON DELETE CASCADE,kind TEXT,title TEXT,details TEXT,date DATE);

    CREATE INDEX IF NOT EXISTS idx_appointments_user_date ON appointments(user_id,appointment_date,appointment_time);
    CREATE INDEX IF NOT EXISTS idx_appointments_doctor_date ON appointments(doctor_id,appointment_date,serial_no);
    CREATE INDEX IF NOT EXISTS idx_reports_user_date ON reports(user_id,date DESC);
    CREATE INDEX IF NOT EXISTS idx_payments_user_date ON payments(user_id,date DESC);
    CREATE INDEX IF NOT EXISTS idx_health_records_user_date ON health_records(user_id,date DESC);
  `);

  const ph=await bcrypt.hash(DEMO_PASSWORD,10);
  await pool.query(`INSERT INTO users(name,email,password_hash,role,profile)
    VALUES($1,$2,$3,$4,$5)
    ON CONFLICT(email) DO NOTHING`,[seed.patient.name,normEmail(seed.patient.email),ph,seed.patient.role,seed.patient.profile]);
  await pool.query(`INSERT INTO users(name,email,password_hash,role,profile)
    VALUES($1,$2,$3,$4,$5)
    ON CONFLICT(email) DO NOTHING`,[seed.provider.name,normEmail(seed.provider.email),ph,seed.provider.role,seed.provider.profile]);

  for(const d of seed.doctors){
    await pool.query(`INSERT INTO doctors(id,name,specialty,title,hospital,chamber,location,rating,reviews,experience,fee,available,bio)
      VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
      ON CONFLICT(id) DO UPDATE SET name=EXCLUDED.name,specialty=EXCLUDED.specialty,title=EXCLUDED.title,hospital=EXCLUDED.hospital,chamber=EXCLUDED.chamber,location=EXCLUDED.location,rating=EXCLUDED.rating,reviews=EXCLUDED.reviews,experience=EXCLUDED.experience,fee=EXCLUDED.fee,available=EXCLUDED.available,bio=EXCLUDED.bio`,
      [d.id,d.name,d.specialty,d.title,d.hospital,d.chamber,d.location,d.rating,d.reviews,d.experience,d.fee,d.available,d.bio]);
  }
  for(const l of seed.labs){
    await pool.query(`INSERT INTO labs(id,name,rating,distance,location,home_collection)
      VALUES($1,$2,$3,$4,$5,$6)
      ON CONFLICT(id) DO UPDATE SET name=EXCLUDED.name,rating=EXCLUDED.rating,distance=EXCLUDED.distance,location=EXCLUDED.location,home_collection=EXCLUDED.home_collection`,
      [l.id,l.name,l.rating,l.distance,l.location,l.homeCollection]);
  }
  const offerCount=Number((await pool.query('SELECT COUNT(*) c FROM lab_offers')).rows[0].c);
  if(!offerCount){for(const x of seed.labOffers)await pool.query('INSERT INTO lab_offers(test_name,lab_id,price,samples_ahead,machines_available,complexity,staff_on_duty) VALUES($1,$2,$3,$4,$5,$6,$7)',x);}

  const demoPatient=(await pool.query('SELECT id FROM users WHERE email=$1',[normEmail(seed.patient.email)])).rows[0];
  if(demoPatient){
    const pu=demoPatient.id;
    const apptCount=Number((await pool.query('SELECT COUNT(*) c FROM appointments WHERE user_id=$1',[pu])).rows[0].c);
    if(!apptCount){const slot=demoAppointmentSlot();await pool.query("INSERT INTO appointments(user_id,doctor_id,appointment_date,appointment_time,serial_no,status,checked_in) VALUES($1,1,$2,$3,20,'Confirmed',true)",[pu,slot.date,slot.time]);}
    await pool.query('INSERT INTO provider_queue(doctor_id,current_token,doctor_delay,avg_consult_min,queue_paused) VALUES(1,13,10,10,false) ON CONFLICT(doctor_id) DO NOTHING');
    const reportCount=Number((await pool.query('SELECT COUNT(*) c FROM reports WHERE user_id=$1',[pu])).rows[0].c);
    if(!reportCount){for(const r of seed.reports)await pool.query('INSERT INTO reports(user_id,type,date,status,summary,values) VALUES($1,$2,$3,$4,$5,$6)',[pu,r.type,r.date,r.status,r.summary,r.values]);}
    const paymentCount=Number((await pool.query('SELECT COUNT(*) c FROM payments WHERE user_id=$1',[pu])).rows[0].c);
    if(!paymentCount){for(const p of seed.payments)await pool.query('INSERT INTO payments(user_id,category,amount,status,date) VALUES($1,$2,$3,$4,$5)',[pu,p.category,p.amount,p.status,p.date]);}
    const careCount=Number((await pool.query('SELECT COUNT(*) c FROM care_plan WHERE user_id=$1',[pu])).rows[0].c);
    if(!careCount){for(const x of seed.carePlan)await pool.query('INSERT INTO care_plan(user_id,title,goal,progress,status) VALUES($1,$2,$3,$4,$5)',[pu,x.title,x.goal,x.progress,x.status]);}
    const recordCount=Number((await pool.query('SELECT COUNT(*) c FROM health_records WHERE user_id=$1',[pu])).rows[0].c);
    if(!recordCount){for(const x of seed.healthRecords)await pool.query('INSERT INTO health_records(user_id,kind,title,details,date) VALUES($1,$2,$3,$4,$5)',[pu,x.kind,x.title,x.details,x.date]);}
  }
}

const q=async(text,params=[])=>usePg?(await pool.query(text,params)).rows:null;
async function ping(){if(!usePg)return {ok:true,mode:'memory-demo'};const r=await pool.query('SELECT NOW() AS now');return {ok:true,mode:'postgres',now:r.rows[0].now};}
async function getUserByEmail(email){const e=normEmail(email);if(usePg)return (await q('SELECT * FROM users WHERE LOWER(email)=LOWER($1)',[e]))[0];return memory.users.find(u=>normEmail(u.email)===e);}
async function getUser(id){if(usePg)return (await q('SELECT id,name,email,role,profile,created_at,updated_at FROM users WHERE id=$1',[id]))[0];const u=memory.users.find(x=>x.id==id);return u&&(({password_hash,...rest})=>rest)(u);}
async function createUser({name,email,password_hash,profile={}}){
  const e=normEmail(email);
  if(usePg)return (await q("INSERT INTO users(name,email,password_hash,role,profile) VALUES($1,$2,$3,'patient',$4) RETURNING id,name,email,role,profile,created_at,updated_at",[String(name).trim(),e,password_hash,profile]))[0];
  const nextId=Math.max(0,...memory.users.map(x=>Number(x.id)||0))+1;
  const u={id:nextId,name:String(name).trim(),email:e,password_hash,role:'patient',profile:{...profile},created_at:new Date().toISOString(),updated_at:new Date().toISOString()};
  memory.users.push(u);return getUser(u.id);
}
async function updateUserProfile(id,{name,profile={}}){
  if(usePg){
    const rows=await q(`UPDATE users SET name=COALESCE(NULLIF($2,''),name),profile=COALESCE(profile,'{}'::jsonb) || $3::jsonb,updated_at=NOW() WHERE id=$1 RETURNING id,name,email,role,profile,created_at,updated_at`,[id,String(name||'').trim(),JSON.stringify(profile||{})]);
    return rows[0];
  }
  const u=memory.users.find(x=>x.id==id);if(!u)return null;
  if(String(name||'').trim())u.name=String(name).trim();u.profile={...(u.profile||{}),...(profile||{})};u.updated_at=new Date().toISOString();return getUser(id);
}
async function doctors(filters={}){if(usePg){let sql='SELECT * FROM doctors WHERE 1=1',p=[];if(filters.specialty){p.push(filters.specialty);sql+=` AND specialty=$${p.length}`;}if(filters.query){p.push(`%${filters.query}%`);sql+=` AND (name ILIKE $${p.length} OR specialty ILIKE $${p.length} OR hospital ILIKE $${p.length} OR location ILIKE $${p.length})`;}return q(sql+' ORDER BY rating DESC',p);}return memory.doctors.filter(d=>(!filters.specialty||d.specialty===filters.specialty)&&(!filters.query||JSON.stringify(d).toLowerCase().includes(filters.query.toLowerCase()))).sort((a,b)=>b.rating-a.rating);}
async function doctor(id){if(usePg)return (await q('SELECT * FROM doctors WHERE id=$1',[id]))[0];return memory.doctors.find(x=>x.id==id);}
async function appointments(userId){if(usePg)return q('SELECT a.*,d.name doctor_name,d.specialty,d.title,d.hospital,d.chamber,d.fee FROM appointments a JOIN doctors d ON d.id=a.doctor_id WHERE a.user_id=$1 ORDER BY a.appointment_date ASC,a.appointment_time ASC',[userId]);return memory.appointments.filter(a=>a.user_id==userId).map(a=>({...a,...(()=>{const d=memory.doctors.find(x=>x.id===a.doctor_id);return {doctor_name:d.name,specialty:d.specialty,title:d.title,hospital:d.hospital,chamber:d.chamber,fee:d.fee};})()})).sort((a,b)=>`${a.appointment_date} ${a.appointment_time}`.localeCompare(`${b.appointment_date} ${b.appointment_time}`));}
async function createAppointment(userId,data){const d=await doctor(data.doctor_id);if(!d)throw new Error('Doctor not found');let maxSerial=19;if(usePg){const row=(await q('SELECT COALESCE(MAX(serial_no),19) AS max_serial FROM appointments WHERE doctor_id=$1 AND appointment_date=$2',[data.doctor_id,data.date]))[0];maxSerial=Number(row?.max_serial||19);}else{maxSerial=Math.max(19,...memory.appointments.filter(a=>a.doctor_id==data.doctor_id&&String(a.appointment_date).slice(0,10)===String(data.date).slice(0,10)).map(a=>Number(a.serial_no||0)));}const serial=maxSerial+1;if(usePg){const created=(await q("INSERT INTO appointments(user_id,doctor_id,appointment_date,appointment_time,serial_no,status,checked_in) VALUES($1,$2,$3,$4,$5,'Confirmed',false) RETURNING *",[userId,data.doctor_id,data.date,data.time,serial]))[0];await q('INSERT INTO provider_queue(doctor_id,current_token,doctor_delay,avg_consult_min,queue_paused) VALUES($1,$2,0,10,false) ON CONFLICT DO NOTHING',[data.doctor_id,Math.max(0,serial-7)]);return {...created,doctor_name:d.name,specialty:d.specialty,title:d.title,hospital:d.hospital,chamber:d.chamber,fee:d.fee};}const a={id:Math.max(0,...memory.appointments.map(x=>x.id))+1,user_id:userId,doctor_id:Number(data.doctor_id),appointment_date:data.date,appointment_time:data.time,serial_no:serial,status:'Confirmed',checked_in:false,created_at:new Date().toISOString()};memory.appointments.push(a);if(!memory.providerQueue.some(x=>x.doctor_id===a.doctor_id))memory.providerQueue.push({doctor_id:a.doctor_id,current_token:Math.max(0,serial-7),doctor_delay:0,avg_consult_min:10,queue_paused:false});return {...a,doctor_name:d.name,specialty:d.specialty,title:d.title,hospital:d.hospital,chamber:d.chamber,fee:d.fee};}
async function appointment(id,userId){const all=await appointments(userId);return all.find(a=>a.id==id);}
async function queue(doctorId){if(usePg){let r=(await q('SELECT * FROM provider_queue WHERE doctor_id=$1',[doctorId]))[0];if(!r){await q('INSERT INTO provider_queue(doctor_id,current_token,doctor_delay,avg_consult_min,queue_paused) VALUES($1,0,0,10,false) ON CONFLICT DO NOTHING',[doctorId]);r=(await q('SELECT * FROM provider_queue WHERE doctor_id=$1',[doctorId]))[0];}return r;}let r=memory.providerQueue.find(x=>x.doctor_id==doctorId);if(!r){r={doctor_id:Number(doctorId),current_token:0,doctor_delay:0,avg_consult_min:10,queue_paused:false};memory.providerQueue.push(r);}return r;}
async function updateQueue(doctorId,patch){const cur=await queue(doctorId);const n={...cur,...patch};if(usePg){await q('UPDATE provider_queue SET current_token=$2,doctor_delay=$3,avg_consult_min=$4,queue_paused=$5 WHERE doctor_id=$1',[doctorId,n.current_token,n.doctor_delay,n.avg_consult_min,n.queue_paused]);return queue(doctorId);}Object.assign(cur,n);return cur;}
async function labOffers(test){if(usePg)return q(`SELECT o.*,l.name lab_name,l.rating,l.distance,l.location,l.home_collection FROM lab_offers o JOIN labs l ON l.id=o.lab_id ${test?'WHERE o.test_name=$1':''} ORDER BY o.price`,test?[test]:[]);return memory.labOffers.filter(x=>!test||x.test_name===test).map(x=>({...x,...(()=>{const l=memory.labs.find(y=>y.id===x.lab_id);return {lab_name:l.name,rating:l.rating,distance:l.distance,location:l.location,home_collection:l.homeCollection};})()})).sort((a,b)=>a.price-b.price);}
async function tests(){const all=await labOffers();return [...new Set(all.map(x=>x.test_name))];}
async function reports(userId){if(usePg)return q('SELECT * FROM reports WHERE user_id=$1 ORDER BY date DESC',[userId]);return memory.reports.filter(x=>x.user_id==userId).sort((a,b)=>String(b.date).localeCompare(String(a.date)));}
async function payments(userId){if(usePg)return q('SELECT * FROM payments WHERE user_id=$1 ORDER BY date DESC',[userId]);return memory.payments.filter(x=>x.user_id==userId);}
async function carePlan(userId){if(usePg)return q('SELECT * FROM care_plan WHERE user_id=$1',[userId]);return memory.carePlan.filter(x=>x.user_id==userId);}
async function healthRecords(userId){if(usePg)return q('SELECT * FROM health_records WHERE user_id=$1 ORDER BY date DESC',[userId]);return memory.healthRecords.filter(x=>x.user_id==userId).sort((a,b)=>String(b.date).localeCompare(String(a.date)));}
async function addHealthRecord(userId,{kind,title,details,date}){if(usePg)return (await q('INSERT INTO health_records(user_id,kind,title,details,date) VALUES($1,$2,$3,$4,$5) RETURNING *',[userId,kind,title,details,date]))[0];const row={id:Math.max(0,...memory.healthRecords.map(x=>Number(x.id)||0))+1,user_id:userId,kind,title,details,date};memory.healthRecords.push(row);return row;}

module.exports={init,ping,getUserByEmail,getUser,createUser,updateUserProfile,doctors,doctor,appointments,appointment,createAppointment,queue,updateQueue,labOffers,tests,reports,payments,carePlan,healthRecords,addHealthRecord,isPostgres:usePg};
