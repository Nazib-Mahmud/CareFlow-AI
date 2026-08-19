# CareFlow AI v1.4 — PostgreSQL Setup (Bangla)

## কোন mode কখন ব্যবহার করবেন
- Hackathon quick demo: `REQUIRE_DATABASE=false` এবং `DATABASE_URL=` খালি থাকলে temporary memory demo mode চলবে। Restart করলে নতুন data হারাবে।
- Real / Deploy / Persistent: PostgreSQL ব্যবহার করুন। `DATABASE_URL` দিন এবং `REQUIRE_DATABASE=true` রাখুন। Registration, profile, appointment, queue, report/payment records database-এ থাকবে।

## Local PostgreSQL
1. PostgreSQL install করুন এবং service চালু রাখুন।
2. `careflow` নামে database create করুন।
3. Connection URL বানান: `postgresql://postgres:YOUR_PASSWORD@localhost:5432/careflow`
4. Project folder-এ `CONFIGURE-POSTGRES.bat` চালান।
5. URL paste করুন। Script `.env` update করবে এবং connection test করবে।
6. তারপর `RUN-CAREFLOW.bat` চালান।
7. `http://localhost:5000/api/health` open করলে `database: postgres` এবং `persistence: persistent` দেখা উচিত।

## Render deploy
`render.yaml` Web Service + PostgreSQL database connect করে। Production-এ `REQUIRE_DATABASE=true`, তাই database connection ছাড়া app start হবে না। Render dashboard-এ `GEMINI_API_KEY` secret হিসেবে দিন।

## Security
- `.env` share করবেন না।
- `.env` GitHub-এ push করবেন না। `.gitignore`-এ এটি block করা আছে।
- Render-এ secret values Environment Variables-এ রাখুন।
