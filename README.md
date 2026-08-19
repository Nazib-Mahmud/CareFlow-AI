# CareFlow AI v1.4 — Real Accounts, PostgreSQL & Dark Mode

This build upgrades the hackathon prototype into a deployment-oriented version with **real patient registration**, **persistent PostgreSQL storage**, **editable patient profiles**, and a **full light/dark theme**. Demo accounts are still available for presentation speed, but deployed user data is designed to persist in PostgreSQL.

## v1.4 quick start

1. Run `SETUP-FIRST-TIME.bat`.
2. Optional conversational AI: run `SETUP-GEMINI.bat`.
3. For real local persistence, create a PostgreSQL database and run `CONFIGURE-POSTGRES.bat`.
4. Run `RUN-CAREFLOW.bat`.
5. Open `http://localhost:5000`.

### Account modes
- **Create Account**: new patient registration with name, email, phone, age, gender, blood group, location and emergency contact.
- **Demo Patient**: pre-seeded hackathon journey.
- **Provider Console**: update live doctor queue state.

### Database behavior
- No `DATABASE_URL` + `REQUIRE_DATABASE=false` → temporary memory demo.
- PostgreSQL `DATABASE_URL` → persistent registration/profile/appointment/queue data.
- Render sets `REQUIRE_DATABASE=true`, so production deployment will not silently fall back to memory.

### Dark mode
Use the moon/sun button from login, patient dashboard or provider console. The preference is stored in browser `localStorage` and applies to cards, navigation, AI Assistant, forms, tables and settings.

See `DATABASE-SETUP-BANGLA.md` and `UPGRADE-v1.4.md` for details.

---

# CareFlow AI — Final Hackathon Project

**CareFlow AI** is a deploy-ready AI-powered patient journey platform focused on one clear problem: patients should know **whom to see, where to go, when to arrive, and where to complete tests efficiently**.

## Core patient journey

1. **AI Symptom / Care Navigation** — free-text symptoms are classified to an appropriate specialty and urgency level. It does **not** claim a diagnosis.
2. **Smart Doctor Discovery** — doctors are shown with specialty, designation, hospital/chamber, rating, experience, fee and availability.
3. **Appointment Booking + Serial** — a confirmed appointment receives a token/serial.
4. **AI Queue & Arrival-Time Prediction** — predicts expected waiting time and a recommended arrival time from patients ahead, adaptive consultation average, doctor delay, check-in and queue state.
5. **LabFlow AI** — compares lab price, rating, distance and predicted turnaround time.
6. **Reports & Results** — stores reports and exposes a patient-friendly summary with a medical-safety disclaimer.
7. **CareFlow AI Assistant** — one context-aware assistant for symptoms, doctors, queue ETA, reports, labs and billing.
8. **Treatment Cost / Billing** — shows paid, due and total recorded healthcare cost.
9. **Provider Console** — hospital/provider staff can update the live current token, consultation average and doctor delay. Patient ETA then uses the changed live state.

## AI / ML models

The project ships with trained JSON model artifacts. Core predictions do not require an external LLM API.

| Module | Model | Prototype training data | Current synthetic/curated test metric |
|---|---|---:|---|
| Symptom → specialty routing | Multinomial Naive Bayes | 850 bilingual curated/synthetic text examples | 99.4% accuracy |
| Queue waiting-time prediction | Random Forest Regressor | 12,000 synthetic queue scenarios | MAE 14.79 min, RMSE 19.69, R² 0.971 |
| Lab turnaround prediction | Random Forest Regressor | 9,000 synthetic lab workload scenarios | MAE 8.20 min, RMSE 10.90, R² 0.940 |
| CareSlot no-show risk | Logistic Regression | 7,000 synthetic appointment scenarios | 70.3% accuracy |

> **Important:** These metrics are prototype validation on synthetic/curated data. They are **not clinical validation** and must not be represented as real-world medical accuracy.

Re-train the deterministic hackathon models with:

```bash
npm run train
```

Training code is in `scripts/train-models.js`; exported model artifacts are in `models/`.

## Technology

- Frontend: responsive HTML + CSS + vanilla JavaScript SPA
- Backend: Node.js + Express REST API
- Authentication: JWT + bcrypt
- Database: PostgreSQL when `DATABASE_URL` is provided; seeded in-memory demo mode otherwise
- ML inference: Node.js, model files loaded from JSON
- Deployment: Render Blueprint (`render.yaml`) and Dockerfile included

## Local run — easiest way on Windows

1. Install **Node.js 20+**.
2. Extract the ZIP.
3. Double-click `SETUP-FIRST-TIME.bat`.
4. Double-click `RUN-CAREFLOW.bat`.
5. Open `http://localhost:5000`.

You can also use:

```bash
npm install
npm start
```

### Demo accounts

- Patient: `patient@careflow.ai` / `demo1234`
- Provider: `provider@careflow.ai` / `demo1234`

If no PostgreSQL URL is configured, the project intentionally starts in **memory-demo mode** so the hackathon demo works immediately.

## PostgreSQL mode

Copy `.env.example` to `.env` and set:

```env
PORT=5000
JWT_SECRET=your-long-random-secret
DATABASE_URL=postgresql://user:password@host:5432/database
APP_TIMEZONE=Asia/Dhaka
```

Then start the app. The backend creates and seeds required demo tables automatically if the database is empty.

## Main API endpoints

- `GET /api/health`
- `POST /api/auth/login`
- `POST /api/symptoms/analyze`
- `GET /api/doctors`
- `POST /api/appointments`
- `GET /api/queue/eta/:appointmentId`
- `GET /api/labs/compare?test=...`
- `GET /api/reports`
- `GET /api/payments`
- `POST /api/assistant`
- `PATCH /api/provider/queue/:doctorId`
- `GET /api/models/metrics`

## Hackathon demo sequence

1. Login as patient.
2. Open **Symptom Check** and enter symptoms.
3. Show AI specialty + urgency routing and matching doctors.
4. Open a doctor profile and book an appointment.
5. Show the generated token and **Queue Tracker**.
6. Login as provider and change the current token / delay.
7. Login back as patient and refresh the ETA to show a live change.
8. Open **Labs & Tests** and compare price + predicted turnaround.
9. Open **AI Assistant** and ask: “What is my queue ETA?”, “Explain my latest report”, or “How much have I paid?”
10. Show `/api/models/metrics` if judges ask for model evidence.

## Medical-safety boundaries

- Symptom AI is **care navigation**, not a diagnostic device.
- Possible causes are educational prompts for discussion with a qualified clinician.
- No medicine dose or prescription is generated.
- Lab/report explanations are not a replacement for clinician review.
- Synthetic model performance must not be presented as clinical accuracy.

## Deployment

A Render Blueprint is included. See `DEPLOY-RENDER.md` for the deployment steps.


## v1.1 Reliability Fixes

- The AI Assistant is now **context-aware**. With `GEMINI_API_KEY`, it uses Gemini for open-ended conversation while grounding patient-specific facts in CareFlow data. Without a key, a richer local grounded assistant still handles symptoms, doctors, appointments, queue ETA, labs, reports, billing, care plan and health records.
- The assistant sends recent conversation history, so follow-up questions no longer behave like isolated fixed templates.
- Appointment booking now tracks the **exact appointment just created**. Queue Tracker opens with that appointment ID instead of silently selecting an older booking.
- Queue ETA preserves the booked date/time as a hard lower bound. A future 6:30 PM booking cannot become a 10:00 AM ETA. Live Random Forest queue pressure can move the estimate later, not earlier than the future booked time.
- Appointment date/time logic is aligned to `APP_TIMEZONE=Asia/Dhaka`.
- Doctor booking slots are generated from each doctor's stated chamber availability rather than a fixed morning/evening list.

### AI Assistant mode
Core ML does **not** require an API key. For a more natural chatbot, set:

```env
GEMINI_API_KEY=your_google_ai_studio_key
GEMINI_MODEL=gemini-2.5-flash
```

On Render, `render.yaml` declares `GEMINI_API_KEY` as a secret placeholder (`sync: false`), so enter the key during Blueprint creation or add it manually in **Environment**. Never commit a real API key.


## Proper AI Assistant (Gemini) — one-time setup

CareFlow works without a cloud key using the local grounded fallback. For open-ended conversational answers, run `SETUP-GEMINI.bat` on Windows, paste a Gemini API key from Google AI Studio, and let the script test it. The app now loads `.env` automatically on local runs.

Default model: `gemini-3.5-flash-lite` (stable, free-tier friendly for hackathon/demo use).
