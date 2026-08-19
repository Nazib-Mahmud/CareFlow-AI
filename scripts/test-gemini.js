const {loadLocalEnv}=require('../lib/load-env');
loadLocalEnv();
const key=String(process.env.GEMINI_API_KEY||'').trim();
const model=String(process.env.GEMINI_MODEL||'gemini-3.5-flash-lite').trim();
if(!key){console.error('ERROR: GEMINI_API_KEY is empty.');process.exit(1);}
(async()=>{
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),15000);
  try{
    const r=await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,{
      method:'POST',
      headers:{'Content-Type':'application/json','x-goog-api-key':key},
      signal:controller.signal,
      body:JSON.stringify({contents:[{role:'user',parts:[{text:'Reply with exactly: CareFlow AI connected'}]}],generationConfig:{temperature:0,maxOutputTokens:30}})
    });
    const data=await r.json().catch(()=>({}));
    if(!r.ok){console.error(`ERROR: Gemini returned HTTP ${r.status}.`,data?.error?.message||'');process.exit(1);}
    const text=(data?.candidates?.[0]?.content?.parts||[]).map(x=>x.text||'').join('').trim();
    console.log(`SUCCESS: ${model} is connected.`);
    console.log(`Response: ${text||'(empty response)'}`);
  }catch(e){console.error('ERROR:',e.name==='AbortError'?'Connection timed out.':e.message);process.exit(1)}
  finally{clearTimeout(timer)}
})();
