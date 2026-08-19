# CareFlow AI v1.1 — Reliability Fix Report

## Fixed issue 1 — AI Assistant repeated the same reply

### Root cause
The first build used a small regular-expression intent router with one fixed response template per intent. Different questions that landed in the same intent therefore looked like the same answer.

### Fix
- Added richer intent routing for greeting, capabilities, symptoms, doctors, appointment, queue, reports, labs, payment, care plan, records and overall status.
- Local fallback now reads live CareFlow patient data and builds an answer from the actual question/context.
- Recent conversation history is sent with every assistant request.
- Optional Gemini integration was added for open-ended natural conversation. Patient-specific facts remain grounded in CareFlow data. Core ML still runs locally and does not need Gemini.
- If Gemini is unavailable, CareFlow automatically falls back to the local grounded assistant.

## Fixed issue 2 — Booked evening appointment showed a morning ETA

### Root causes
- The queue model result was formatted as `now + predicted minutes` without treating the booked appointment as a scheduling constraint.
- Future-day appointments did not contribute their date/time offset to the displayed ETA.
- After a new booking, Queue Tracker could silently use a different/older appointment.
- Appointment slot choices were a fixed generic list rather than the selected doctor's stated chamber hours.

### Fix
- The exact booked appointment ID is carried into Queue Tracker after booking.
- Booked date/time is now a hard lower bound: a future 6:30 PM appointment cannot produce an ETA earlier than 6:30 PM.
- Random Forest predicts live operational queue pressure; schedule logic combines it with the booked slot using `max(booked-time offset, live queue wait)`.
- Recommended arrival is calculated from the corrected final ETA.
- All server-side ETA/date formatting uses `APP_TIMEZONE` (default `Asia/Dhaka`).
- Doctor slots are generated from each doctor's stated availability.
- Past appointment slots are rejected by the API.

## Verification

Automated tests in this build cover:
- symptom ML routing,
- queue ETA increasing with more patients,
- positive lab ETA,
- future booked time as a hard ETA lower bound,
- live queue pressure moving ETA later,
- tomorrow-evening appointment formatting correctly,
- different assistant questions routing to different intents.

Current result: **7 passed, 0 failed**.

> Note: In this build environment external npm dependency download was unavailable, so a full Express browser launch could not be performed here. JavaScript syntax checks and dependency-free automated logic tests passed. Run `npm install` on the target laptop/Render, then use the included setup/run scripts for end-to-end testing.
