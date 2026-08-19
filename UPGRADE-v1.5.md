# CareFlow AI v1.5 — UI Reliability & Dark Mode Polish

## Fixed
- CareFlow logo in the authenticated sidebar is now an accessible Home/Overview shortcut.
- The AI Assistant quick-action buttons now use proper dark surfaces, borders, hover states, and readable contrast.
- The old arrow-only logout control was replaced with a clear `Sign out` action and confirmation dialog.
- `Secure session` is now a real `Session active` control. Clicking it opens live session/connection information including authentication, transport, PostgreSQL persistence, AI assistant status, and timezone.
- Local development no longer overstates transport security: the session panel clearly distinguishes local HTTP from deployed HTTPS.

## Preserved
- Existing CareFlow pages, PostgreSQL logic, Gemini setup, ML models, registration, appointment/queue behavior and deployment configuration remain intact.
