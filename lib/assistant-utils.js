function assistantIntent(msg){
  const t=String(msg||'').toLowerCase();
  if(/^(hi|hello|hey|হাই|হ্যালো|সালাম|assalam)/.test(t))return 'greeting';
  if(/what can you do|who are you|what is careflow|help me|তুমি কে|তুমি কি করতে|কি কি পারো|কী কী পারো|careflow কি|capabilit/.test(t))return 'capabilities';
  if(/queue|eta|wait|serial|token|arrival|when should i arrive|কতক্ষণ|সিরিয়াল|সিরিয়াল|কখন যাব|ওয়েট|অপেক্ষা/.test(t))return 'queue';
  if(/appointment|booking|booked|schedule|reschedule|অ্যাপয়েন্ট|অ্যাপয়েন্ট|বুকিং|শিডিউল/.test(t))return 'appointment';
  if(/report|cbc|result|রিপোর্ট|রিপোর্ট|রেজাল্ট/.test(t))return 'report';
  if(/lab|test|price|cost|diagnostic|টেস্ট|খরচ|ল্যাব|ডায়াগনস্টিক|ডায়াগনস্টিক/.test(t))return 'lab';
  if(/payment|bill|due|paid|expense|পেমেন্ট|বিল|বকেয়া|বকেয়া|খরচ করেছি/.test(t))return 'payment';
  if(/care plan|goal|water|walk|sleep|পানি|হাঁটা|ঘুম|কেয়ার প্ল্যান/.test(t))return 'care';
  if(/record|history|previous|রেকর্ড|হিস্ট্রি|আগের/.test(t))return 'records';
  if(/doctor|specialist|professor|department head|consultant|ডাক্তার|বিশেষজ্ঞ|প্রফেসর|বিভাগ/.test(t))return 'doctor';
  if(/symptom|fever|headache|pain|cough|vomit|dizzy|chest|breath|জ্বর|ব্যথা|কাশি|বমি|মাথা|শ্বাস|বুক/.test(t))return 'symptom';
  if(/overall|summary|status|আমার অবস্থা|ওভারভিউ|সামারি/.test(t))return 'overview';
  return 'open';
}
module.exports={assistantIntent};
