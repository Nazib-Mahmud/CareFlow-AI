# CareFlow AI v1.4 — Production Data + Dark Mode Upgrade

## Added
- Real patient Create Account UI.
- Registration fields: name, email, phone, age, gender, blood group, location, emergency contact, password.
- Password hashing and normalized email login.
- Real profile editing through `PATCH /api/me`.
- PostgreSQL persistence hardening with idempotent seed data and indexes.
- Production `REQUIRE_DATABASE=true` safety on Render.
- PostgreSQL health check in `/api/health`.
- Full light/dark theme toggle on login, patient dashboard, AI chat, tables and provider console.
- Theme preference saved in browser localStorage.
- `.gitignore` protects `.env`.
- `CONFIGURE-POSTGRES.bat`, `CHECK-DATABASE.bat`, and database setup guide.

Newly registered users start with a clean patient account. Demo medical history remains only on the demo patient account.
