const fs = require('fs');
const path = require('path');
const OUT = path.join(__dirname, '..', 'models');
fs.mkdirSync(OUT, { recursive: true });

function rngFactory(seed=42){ let x=seed>>>0; return ()=>{ x=(1664525*x+1013904223)>>>0; return x/4294967296; }; }
const rng = rngFactory(20260818);
function normal(mean=0, sd=1){ const u=Math.max(rng(),1e-12), v=rng(); return mean + sd*Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v); }
function shuffle(a){ for(let i=a.length-1;i>0;i--){ const j=Math.floor(rng()*(i+1)); [a[i],a[j]]=[a[j],a[i]];} return a; }
function mean(a){ return a.reduce((s,x)=>s+x,0)/Math.max(a.length,1); }
function metricsReg(y,p){ const e=y.map((v,i)=>p[i]-v); const mae=mean(e.map(Math.abs)); const rmse=Math.sqrt(mean(e.map(x=>x*x))); const ym=mean(y); const ssr=y.reduce((s,v,i)=>s+(v-p[i])**2,0); const sst=y.reduce((s,v)=>s+(v-ym)**2,0); return {mae:+mae.toFixed(2),rmse:+rmse.toFixed(2),r2:+(1-ssr/Math.max(sst,1e-9)).toFixed(3)}; }

function buildTree(rows, targets, idxs, depth, maxDepth, minSamples, featureCount){
  const vals=idxs.map(i=>targets[i]);
  const nodeMean=mean(vals);
  if(depth>=maxDepth || idxs.length<=minSamples || vals.every(v=>Math.abs(v-nodeMean)<1e-6)) return {leaf:+nodeMean.toFixed(5)};
  const nFeatures=rows[0].length;
  const feats=shuffle([...Array(nFeatures).keys()]).slice(0,Math.min(featureCount,nFeatures));
  let best=null;
  for(const f of feats){
    const featureVals=idxs.map(i=>rows[i][f]).sort((a,b)=>a-b);
    const thresholds=[];
    const steps=Math.min(12, Math.max(3, Math.floor(featureVals.length/20)));
    for(let s=1;s<steps;s++) thresholds.push(featureVals[Math.floor((s/steps)*(featureVals.length-1))]);
    for(const t of [...new Set(thresholds)]){
      const left=[], right=[];
      for(const i of idxs) (rows[i][f]<=t?left:right).push(i);
      if(left.length<minSamples/2 || right.length<minSamples/2) continue;
      const lm=mean(left.map(i=>targets[i])), rm=mean(right.map(i=>targets[i]));
      let loss=0;
      for(const i of left) loss+=(targets[i]-lm)**2;
      for(const i of right) loss+=(targets[i]-rm)**2;
      if(!best || loss<best.loss) best={f,t,left,right,loss};
    }
  }
  if(!best) return {leaf:+nodeMean.toFixed(5)};
  return {feature:best.f,threshold:+best.t.toFixed(5),left:buildTree(rows,targets,best.left,depth+1,maxDepth,minSamples,featureCount),right:buildTree(rows,targets,best.right,depth+1,maxDepth,minSamples,featureCount)};
}
function trainForest(rows, targets, opts={trees:31,maxDepth:8,minSamples:20}){
  const forest=[]; const n=rows.length; const mtry=Math.max(2,Math.round(Math.sqrt(rows[0].length)));
  for(let t=0;t<opts.trees;t++){
    const sample=[]; for(let i=0;i<n;i++) sample.push(Math.floor(rng()*n));
    forest.push(buildTree(rows,targets,sample,0,opts.maxDepth,opts.minSamples,mtry));
  }
  return {type:'random_forest_regressor',trees:forest,featureCount:rows[0].length};
}
function evalTree(tree,row){ if(Object.hasOwn(tree,'leaf')) return tree.leaf; return evalTree(row[tree.feature]<=tree.threshold?tree.left:tree.right,row); }
function evalForest(model,row){ return mean(model.trees.map(t=>evalTree(t,row))); }

function queueRecord(){
  const patientsAhead=Math.floor(rng()*26); const avgConsult=6+Math.round(rng()*16); const doctorDelay=Math.max(0,Math.round(normal(10,12)));
  const minutesUntilStart=Math.max(0,Math.round(normal(20,35))); const checkedIn=rng()<.65?1:0; const queuePaused=rng()<.07?1:0;
  const noShowRate=Math.max(0,Math.min(.35,normal(.11,.07))); const hour=8+Math.floor(rng()*12);
  const effectiveAhead=Math.max(0,patientsAhead*(1-noShowRate));
  let target=effectiveAhead*avgConsult + doctorDelay + Math.max(0,minutesUntilStart)*0.82 + queuePaused*(12+avgConsult*1.7) - checkedIn*3;
  target += (hour>=17?4:0) + normal(0,6);
  target=Math.max(0, target);
  return {x:[patientsAhead,avgConsult,doctorDelay,minutesUntilStart,checkedIn,queuePaused,noShowRate,hour],y:target};
}
function labRecord(){
  const queue=Math.floor(rng()*55); const machines=1+Math.floor(rng()*4); const complexity=1+Math.floor(rng()*5); const urgent=rng()<.12?1:0; const staff=1+Math.floor(rng()*5); const hour=7+Math.floor(rng()*14);
  let target=12 + queue*(3.4/machines) + complexity*10 + Math.max(0,3-staff)*7 + (hour>=16?8:0) - urgent*9 + normal(0,5);
  target=Math.max(8,target);
  return {x:[queue,machines,complexity,urgent,staff,hour],y:target};
}

function trainRegression(name, generator, n, featureNames){
  const all=Array.from({length:n},generator); shuffle(all); const cut=Math.floor(n*.8); const tr=all.slice(0,cut), te=all.slice(cut);
  const model=trainForest(tr.map(r=>r.x),tr.map(r=>r.y)); model.featureNames=featureNames;
  const pred=te.map(r=>evalForest(model,r.x)); const met=metricsReg(te.map(r=>r.y),pred);
  fs.writeFileSync(path.join(OUT,`${name}.json`),JSON.stringify(model));
  return {records:n,split:'80/20',...met};
}

function tokenize(s){ return s.toLowerCase().replace(/[^a-z0-9\u0980-\u09ff\s]/g,' ').split(/\s+/).filter(Boolean); }
function buildTextDataset(){
  const specs={
    'General Medicine':['fever body ache weakness fatigue cold cough flu chills','জ্বর শরীর ব্যথা দুর্বলতা সর্দি কাশি ক্লান্তি'],
    'Cardiology':['chest pain palpitation heart racing pressure in chest breathless','বুকে ব্যথা বুক ধড়ফড় হার্টবিট চাপ'],
    'Neurology':['migraine severe headache dizziness fainting seizure numbness tingling','মাইগ্রেন মাথা ব্যথা মাথা ঘোরা খিঁচুনি অবশ'],
    'Dermatology':['skin rash itching redness acne eczema lesion allergy skin','চামড়ায় র‍্যাশ চুলকানি লাল দাগ ব্রণ অ্যালার্জি'],
    'Gastroenterology':['stomach pain acidity vomiting nausea diarrhea constipation indigestion','পেট ব্যথা গ্যাস বমি বমি ভাব ডায়রিয়া কোষ্ঠকাঠিন্য'],
    'Orthopedics':['joint pain back pain knee pain fracture swelling muscle injury','হাঁটু ব্যথা জয়েন্ট ব্যথা কোমর ব্যথা হাড় আঘাত ফোলা'],
    'ENT':['ear pain sore throat sinus nose blockage tonsil hearing','কান ব্যথা গলা ব্যথা সাইনাস নাক বন্ধ টনসিল'],
    'Pulmonology':['shortness of breath asthma wheezing persistent cough lung breathing','শ্বাসকষ্ট হাঁপানি শোঁ শোঁ কাশি ফুসফুস'],
    'Gynecology':['irregular period pregnancy pelvic pain menstrual bleeding women health','অনিয়মিত মাসিক গর্ভাবস্থা তলপেট ব্যথা মাসিক'],
    'Pediatrics':['child baby infant fever child cough vaccination growth','শিশু বাচ্চার জ্বর কাশি টিকা বৃদ্ধি']
  };
  const templates=['I have {x}','I am having {x} for two days','please help with {x}','which doctor for {x}','my symptoms are {x}','আমার {x} হচ্ছে','দুই দিন ধরে {x}','{x} হলে কোন ডাক্তার দেখাব'];
  const rows=[];
  for(const [label,phrases] of Object.entries(specs)){
    const words=phrases.join(' ').split(/\s+/);
    for(let i=0;i<85;i++){
      const take=2+Math.floor(rng()*Math.min(5,words.length-1)); const chosen=shuffle([...words]).slice(0,take).join(' '); const tpl=templates[Math.floor(rng()*templates.length)]; rows.push({text:tpl.replace('{x}',chosen),label});
    }
  }
  return rows;
}
function trainNB(rows){
  const classes=[...new Set(rows.map(r=>r.label))]; const vocab=new Set(); const counts={}, totals={}, priors={};
  for(const c of classes){counts[c]={};totals[c]=0;priors[c]=rows.filter(r=>r.label===c).length/rows.length;}
  for(const r of rows){ for(const w of tokenize(r.text)){ vocab.add(w); counts[r.label][w]=(counts[r.label][w]||0)+1; totals[r.label]++; } }
  return {type:'multinomial_nb',classes,vocab:[...vocab],counts,totals,priors};
}
function predictNB(model,text){ const ws=tokenize(text); let best=null; const V=model.vocab.length; for(const c of model.classes){ let s=Math.log(model.priors[c]||1e-9); for(const w of ws){ s+=Math.log(((model.counts[c][w]||0)+1)/(model.totals[c]+V)); } if(!best||s>best.s)best={label:c,s}; } return best.label; }
function trainSymptomNB(){ const rows=buildTextDataset(); shuffle(rows); const cut=Math.floor(rows.length*.8); const tr=rows.slice(0,cut),te=rows.slice(cut); const model=trainNB(tr); const acc=te.filter(r=>predictNB(model,r.text)===r.label).length/te.length; fs.writeFileSync(path.join(OUT,'symptom_nb.json'),JSON.stringify(model)); return {records:rows.length,split:'80/20',accuracy:+(acc*100).toFixed(1)}; }

function sig(z){ return 1/(1+Math.exp(-Math.max(-35,Math.min(35,z)))); }
function trainNoShow(){
  const rows=[];
  for(let i=0;i<7000;i++){
    const previousNoShows=Math.floor(rng()*5), cancellations=Math.floor(rng()*4), leadDays=Math.floor(rng()*31), reminder=rng()<.65?1:0, evening=rng()<.35?1:0, firstVisit=rng()<.28?1:0;
    const logit=-2.2+previousNoShows*.72+cancellations*.3+leadDays*.025-reminder*.95+evening*.28+firstVisit*.35+normal(0,.35); const y=rng()<sig(logit)?1:0;
    rows.push({x:[previousNoShows,cancellations,leadDays,reminder,evening,firstVisit],y});
  }
  shuffle(rows); const cut=Math.floor(rows.length*.8); const tr=rows.slice(0,cut),te=rows.slice(cut); let w=Array(7).fill(0); const lr=.03;
  for(let epoch=0;epoch<600;epoch++){
    const g=Array(7).fill(0); for(const r of tr){ const z=w[0]+r.x.reduce((s,v,j)=>s+w[j+1]*v,0); const e=sig(z)-r.y; g[0]+=e; r.x.forEach((v,j)=>g[j+1]+=e*v); } w=w.map((v,j)=>v-lr*g[j]/tr.length); }
  const pred=te.map(r=>sig(w[0]+r.x.reduce((s,v,j)=>s+w[j+1]*v,0))>=.5?1:0); const acc=pred.filter((p,i)=>p===te[i].y).length/te.length;
  const model={type:'logistic_regression',weights:w,featureNames:['previousNoShows','cancellations','leadDays','reminderConfirmed','eveningSlot','firstVisit']}; fs.writeFileSync(path.join(OUT,'no_show.json'),JSON.stringify(model)); return {records:rows.length,split:'80/20',accuracy:+(acc*100).toFixed(1)};
}

const metrics={
  generatedAt:new Date().toISOString(),
  note:'Hackathon prototype metrics on deterministic synthetic/curated data; not clinical validation.',
  symptomRouting:trainSymptomNB(),
  queueETA:trainRegression('queue_forest',queueRecord,12000,['patientsAhead','avgConsultMin','doctorDelayMin','minutesUntilStart','checkedIn','queuePaused','historicalNoShowRate','hourOfDay']),
  labETA:trainRegression('lab_forest',labRecord,9000,['samplesAhead','machinesAvailable','testComplexity','urgentPriority','staffOnDuty','hourOfDay']),
  noShow:trainNoShow()
};
fs.writeFileSync(path.join(OUT,'metrics.json'),JSON.stringify(metrics,null,2));
console.log(JSON.stringify(metrics,null,2));
