const APP_TIMEZONE=process.env.APP_TIMEZONE||'Asia/Dhaka';
const dateFormatter=new Intl.DateTimeFormat('en-CA',{timeZone:APP_TIMEZONE,year:'numeric',month:'2-digit',day:'2-digit'});
const timeFormatter=new Intl.DateTimeFormat('en-US',{timeZone:APP_TIMEZONE,hour:'numeric',minute:'2-digit'});
const longDateFormatter=new Intl.DateTimeFormat('en-US',{timeZone:APP_TIMEZONE,month:'short',day:'numeric',year:'numeric'});
function todayStr(now=new Date()){return dateFormatter.format(now);}
function dateOnly(v){if(!v)return '';if(typeof v==='string'&&/^\d{4}-\d{2}-\d{2}/.test(v))return v.slice(0,10);const d=new Date(v);return Number.isNaN(d.getTime())?String(v).slice(0,10):dateFormatter.format(d);}
function timeToMinutes(t){const [h,m]=String(t||'00:00').slice(0,5).split(':').map(Number);return h*60+m;}
function nowMinutes(now=new Date()){const parts=new Intl.DateTimeFormat('en-GB',{timeZone:APP_TIMEZONE,hour:'2-digit',minute:'2-digit',hour12:false}).formatToParts(now);return Number(parts.find(x=>x.type==='hour').value)*60+Number(parts.find(x=>x.type==='minute').value);}
function daySerial(ymd){const [y,m,d]=String(ymd).split('-').map(Number);return Math.floor(Date.UTC(y,m-1,d)/86400000);}
function minutesUntilAppointment(a,now=new Date()){const d=dateOnly(a.appointment_date);if(!/^\d{4}-\d{2}-\d{2}$/.test(d))return 0;return Math.round((daySerial(d)-daySerial(todayStr(now)))*1440+timeToMinutes(a.appointment_time)-nowMinutes(now));}
function formatClockFromNow(minutes,now=new Date()){return timeFormatter.format(new Date(now.getTime()+Math.max(0,minutes)*60000));}
function formatDateTimeFromNow(minutes,now=new Date()){const target=new Date(now.getTime()+Math.max(0,minutes)*60000);const td=dateFormatter.format(target),today=todayStr(now),tomorrow=dateFormatter.format(new Date(now.getTime()+86400000));const prefix=td===today?'Today':td===tomorrow?'Tomorrow':longDateFormatter.format(target);return `${prefix}, ${timeFormatter.format(target)}`;}
function fmt12(t){let [h,m]=String(t||'00:00').slice(0,5).split(':').map(Number);const ap=h>=12?'PM':'AM';h=h%12||12;return `${h}:${String(m).padStart(2,'0')} ${ap}`;}
function appointmentLabel(a){return `${dateOnly(a.appointment_date)} at ${fmt12(a.appointment_time)}`;}
function mergeScheduledAndOperational(scheduledIn,operationalMinutes,uncertainty=12){const finalMinutes=Math.max(0,Math.round(Math.max(scheduledIn,operationalMinutes)));const u=Math.max(7,Math.round(uncertainty||12));return {finalMinutes,lower:Math.max(Math.max(0,scheduledIn),finalMinutes-u),upper:finalMinutes+u,arrivalIn:Math.max(0,finalMinutes-30)};}
module.exports={APP_TIMEZONE,todayStr,dateOnly,timeToMinutes,nowMinutes,minutesUntilAppointment,formatClockFromNow,formatDateTimeFromNow,fmt12,appointmentLabel,mergeScheduledAndOperational};
