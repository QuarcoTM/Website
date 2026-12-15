# Website standards

- No decorative eyebrow labels, redundant headings or labels above headings, decorative numbering such as 01/02/03, unnecessary badges, arrows, or slogans such as “Вашият бизнес. Вашият сайт.”
- Write concise, specific, natural Bulgarian. No generic AI marketing copy, repeated messages or filler explanations. Use design elements only when they serve a purpose. Avoid excessive cards, gradients and borders; tailor each design to the business.
- Preserve meaningful disclosures, functional form labels, actual prices and legal information; do not disguise demos or imply a form sends when it does not.
- Clean URLs without .html; real separate pages for primary navigation, not scroll anchors. Preserve query parameters and browser back/forward/reload behavior.
- Responsive layout, no horizontal overflow, accessible keyboard navigation and smoothly opening/closing mobile menu with hamburger-to-X transition. Respect reduced motion.
- Check internal links, form behavior, pricing calculations, SEO basics, custom 404, performance, and mobile/desktop browser behavior before declaring completion. Report any untested or unavailable feature accurately.
- Preserve a recoverable Git version before major edits; do not change unrelated functionality, pricing, colors or branding without approval.

- Follow DESIGN.md and load design-system.css after page-specific CSS on SiteLab pages. Standalone client demos retain their own visual identity.

- Cookie consent is centralized in studio.js. Necessary storage remains available; optional providers must check window.siteLabConsent.can(category) before loading or sending events, and handle sitelab:consentchange to stop processing and clear their optional storage on withdrawal. Currently only analytics is active. Before adding a new purpose or materially changing providers, document the actual service, purpose, storage, recipients and retention on the privacy page, activate the relevant category, update its description, increment policyVersion and request fresh consent; do not treat consent to currently available cookies as consent to future undisclosed providers. Recheck privacy regressions.
