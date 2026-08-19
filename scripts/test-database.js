const {loadLocalEnv}=require('../lib/load-env');
loadLocalEnv();
const {Pool}=require('pg');
(async()=>{
  const url=String(process.env.DATABASE_URL||'').trim();
  if(!url){console.error('DATABASE_URL is empty. Add your PostgreSQL connection string to .env first.');process.exit(1);}
  const pool=new Pool({connectionString:url,ssl:process.env.NODE_ENV==='production'?{rejectUnauthorized:false}:false,connectionTimeoutMillis:10000});
  try{
    const r=await pool.query('SELECT current_database() database, current_user db_user, NOW() server_time');
    console.log('PostgreSQL connection OK:',r.rows[0]);
  }catch(e){console.error('PostgreSQL connection FAILED:',e.message);process.exitCode=1;}finally{await pool.end();}
})();
