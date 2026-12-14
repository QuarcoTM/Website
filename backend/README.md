> This file describes the inactive legacy portal only. For the live SiteLab contact form see the root README and sitelab-intake.

# SiteLab backend – pending activation

This is source code, not a deployed backend. Keep studio-config.js enabled:false until all checks pass.
1. Create a separate Supabase project in an organization explicitly selected by the owner. Never reuse Agency, Gift, Uredi or Nesti databases. Review schema.sql and deploy on an empty project. Check RLS, explicit grants and storage policies using different test identities; run Supabase security advisors.
2. Disable public signup; create client accounts by invitation. Assign studio_role=admin in trusted Auth app_metadata (never user_metadata). Enable MFA and enforce an appropriate admin authentication policy before storing production data. Sign-in currently uses email/password and in-memory session only.
3. Deploy studio-intake as a public Edge Function with JWT gateway verification disabled ONLY for this endpoint (Turnstile verification is performed in the function). Configure STUDIO_ORIGIN, TURNSTILE_SECRET_KEY and production Turnstile allowed hostname. Do not expose service-role/secret keys. Add abuse/rate-limit controls, audit logs, retention and monitoring prior to launch.
4. Configure public URL, public publishable key and Turnstile site key in studio-config.js. Publish an accurate privacy notice and merchant identification before enabling. Test successful and rejected inquiries, CAPTCHA, authentication, separate client accounts, admin writes, file upload/download, errors, mobile UI and real deployment.
5. The client/admin UI supports record lists, admin create/edit, customer requests/messages and private file storage; analytics, health, invoice data, payment statuses and renewal notifications currently require manually entered records. Automatic email delivery, reminder jobs, accounting and analytics integrations are NOT connected. Configure a verified sender/provider and scheduled jobs separately. No fake live data.
6. Only after tests, enable studio-config.js and add navigation links to profil/ and admin/. Admin link should not be advertised; noindex is not a security control. RLS is the security boundary.

7. Optional reminders.sql queues visible in-app reminders for renewals after a separate pg_cron activation. email-templates.ts prepares branded transactional HTML/plaintext; delivery is not implemented or connected. Test and configure a real mail provider and a durable outbox before enabling delivery.
