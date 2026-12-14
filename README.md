# SiteLab

Bulgarian static website hosted at https://quarcotm.github.io/Website/. Serve the root with a static HTTP server. The public pages share styles.css, studio.css, script.js and studio.js. The configurator uses features.js and the contact form uses intake.js. All prices are estimates. Update matching page copy, features.js and studio.js together when changing rates.

## Active integration

The SiteLab public form uses the sitelab-intake Supabase function and the sitelab_* tables, isolated from existing app records. backend/sitelab.sql has already been applied. Do not replay. Only the server invokes the restricted function. Dashboard operators access the inbox through Table Editor. See backend/report.sql for reporting. No SMTP delivery. The separate legacy portal, studio-config.js, studio-intake and backend/schema.sql are dormant. Do not deploy the legacy portal into this project.

## Deployment

When moving to a custom domain update canonical URLs, sharing metadata, structured data, sitemap, robots, 404 fallback, links and the allowed origin in the function. Host robots.txt at the domain root. Redeploy and test OPTIONS, form delivery, retries, draft retention and opt-out. Set controller details, retention and terms before commercial launch. Maintain a branch snapshot before major edits.
