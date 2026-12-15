# SiteLab

Bulgarian static website hosted at https://quarcotm.github.io/Website/. Serve the root with a static HTTP server. The public pages share styles.css, studio.css, script.js and studio.js. The configurator uses features.js and the contact form uses intake.js. All prices are estimates. Update matching page copy, features.js and studio.js together when changing rates.

## Active integration

The public form, status links, CMS content and both portals use sitelab-portal. The separate sitelab-intake endpoint handles consent-based metrics. The sitelab.sql, portal-v2.sql and portal-versions.sql scripts document the installed database. Do not replay. Legacy studio-* resources are inactive.

In /admin/ use the one-time activation code held in the protected database and rotate it to a personal code. Never store codes in Git. For new inquiries use Получен аванс after confirming the payment. Manual access is still available from Clients. /profil/ shows client-visible records only. Use History for item version recovery, Archive for archived records and the pre-release Git branch for rollback. Use Archive to export encrypted item snapshots and recover selected records as private copies. Snapshots exclude accounts and the inquiry inbox. Financial copies count toward totals. Keep the passphrase separate. These are not full database backups.

Weekly summaries appear under Анализи. The admin tab shows the new inquiry count. With browser notifications enabled in the admin header, polling also runs in a background tab while signed in. Browser throttling or suspension can delay notifications. Polling stops on logout. Transactional welcome email is optional and disabled until configured. Reviews require permission and a verifiable source. Turnstile loads only when both turnstile_public and turnstile_private are configured in the protected sitelab_options table. Use the GitHub Pages hostname in the Cloudflare widget. Never put the secret in frontend code.

## Checks

Run python tools/check.py with Playwright, Chromium and Pillow installed. Set CHROME to use an installed browser. The suite intercepts Supabase calls. Review changed screenshots before deliberately updating visual references with RECORD_VISUAL=1. Use node tools/images.cjs with sharp installed when adding screenshots.

## Deployment

When moving to a custom domain update canonical URLs, sharing metadata, structured data, sitemap, robots, 404 fallback, links and the allowed origin in the function. Host robots.txt at the domain root. Redeploy and test OPTIONS, form delivery, retries, draft retention and opt-out. Set controller details, retention and terms before commercial launch. Maintain a branch snapshot before major edits.

## Advance payments and Resend

Apply backend/advance.sql once before deploying the portal. The admin confirms the received amount, recipient and total. The suggested price comes from the inquiry, the most recent linked offer, or twice the advance. The contract entry records the agreed total for accounting only. It is not a signed document. Existing linked accounts are excluded from automatic creation.

Set SITELAB_RESEND_API_KEY and SITELAB_MAIL_FROM (verified sender address) in Supabase Edge Function Secrets. Keep click tracking off for personal access links. New conversions attempt one transactional email. Resend acceptance does not guarantee delivery. Older unsent messages require an explicit send from the inquiry. Never forward a personal link. Rotate client access to invalidate it. If the server signing key changes, old links still work until revoked but the message cannot be reconstructed.

Run node tools/check-advance.mjs with Node 24 and @electric-sql/pglite installed locally. This uses disposable PostgreSQL and mocked HTTP only.
