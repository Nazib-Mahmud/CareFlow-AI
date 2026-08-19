const fs=require('fs');
const path=require('path');
const readline=require('readline');
const root=path.join(__dirname,'..');
const envPath=path.join(root,'.env');
const examplePath=path.join(root,'.env.example');
const rl=readline.createInterface({input:process.stdin,output:process.stdout});
function ask(q){return new Promise(r=>rl.question(q,r));}
function setKey(text,key,value){const line=`${key}=${value}`;const re=new RegExp(`^${key}=.*$`,'m');return re.test(text)?text.replace(re,line):`${text.trimEnd()}\n${line}\n`;}
(async()=>{
  let text=fs.existsSync(envPath)?fs.readFileSync(envPath,'utf8'):fs.readFileSync(examplePath,'utf8');
  const url=(await ask('Paste PostgreSQL DATABASE_URL: ')).trim();
  if(!/^postgres(ql)?:\/\//i.test(url)){console.error('Invalid PostgreSQL URL. Nothing was changed.');rl.close();process.exit(1);}
  text=setKey(text,'DATABASE_URL',url);
  text=setKey(text,'REQUIRE_DATABASE','true');
  fs.writeFileSync(envPath,text);
  console.log('\nSaved DATABASE_URL in local .env and enabled REQUIRE_DATABASE=true.');
  console.log('The .env file is ignored by Git and should not be shared.');
  rl.close();
})();
