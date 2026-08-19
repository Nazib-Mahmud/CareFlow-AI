const test=require('node:test');
const assert=require('node:assert/strict');
const sched=require('../lib/scheduling');
const {assistantIntent}=require('../lib/assistant-utils');

test('future booked time is a hard lower bound for ETA',()=>{
  // 2026-08-18 18:00 in Asia/Dhaka = 12:00Z
  const now=new Date('2026-08-18T12:00:00Z');
  const scheduled=sched.minutesUntilAppointment({appointment_date:'2026-08-18',appointment_time:'18:30'},now);
  assert.equal(scheduled,30);
  const r=sched.mergeScheduledAndOperational(scheduled,10,12);
  assert.equal(r.finalMinutes,30);
  assert.ok(r.lower>=30);
});

test('live queue pressure can move ETA later than booked time',()=>{
  const r=sched.mergeScheduledAndOperational(30,75,12);
  assert.equal(r.finalMinutes,75);
  assert.equal(r.arrivalIn,45);
});

test('tomorrow evening appointment remains tomorrow, not a morning fallback',()=>{
  const now=new Date('2026-08-18T12:00:00Z'); // 6 PM Dhaka
  const mins=sched.minutesUntilAppointment({appointment_date:'2026-08-19',appointment_time:'18:30'},now);
  assert.equal(mins,1470);
  assert.match(sched.formatDateTimeFromNow(mins,now),/^Tomorrow, 6:30 PM$/);
});

test('assistant routes different questions to different intents',()=>{
  assert.equal(assistantIntent('What is my queue ETA?'),'queue');
  assert.equal(assistantIntent('Explain my CBC report'),'report');
  assert.equal(assistantIntent('How much have I paid?'),'payment');
  assert.equal(assistantIntent('Which professor of Neurology can I see?'),'doctor');
  assert.equal(assistantIntent('I have fever and headache'),'symptom');
  assert.equal(assistantIntent('Tell me about my appointment'),'appointment');
});
