const fs=require('fs');
const path=require('path');

function loadLocalEnv(){
  const file=path.join(__dirname,'..','.env');
  if(!fs.existsSync(file))return false;
  const text=fs.readFileSync(file,'utf8');
  for(const raw of text.split(/\r?\n/)){
    const line=raw.trim();
    if(!line||line.startsWith('#'))continue;
    const i=line.indexOf('=');
    if(i<1)continue;
    const key=line.slice(0,i).trim();
    let value=line.slice(i+1).trim();
    if((value.startsWith('"')&&value.endsWith('"'))||(value.startsWith("'")&&value.endsWith("'"))) value=value.slice(1,-1);
    if(process.env[key]===undefined)process.env[key]=value;
  }
  return true;
}

module.exports={loadLocalEnv};
