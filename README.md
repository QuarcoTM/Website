# SiteLab
Bulgarian static multi-page agency website. No framework, external dependencies or API keys. GitHub Pages: main / root, if enabled. Includes pricing (€99 / €199 / €299), optional support (€9.90 / €19.90), annual cost calculator, mobile navigation, FAQ and three explicitly labeled demos. Contact form creates a local draft only, with copy/download; no submission or backend configured.

Before commercial launch: confirm brand, contact email, legal/business details, taxes and final prices; configure secure contact endpoint and publish applicable privacy/contract terms. Verify actual hosting and domain renewal costs. Previous project saved in branch backup-before-webstudio (65e5f5534087e38154625338e56080646407ee0f).

## Navigation / QA
Public routes are physical directories with index.html, so direct access and refresh work without SPA rewrite rules. Old .html links redirect to corresponding directories; query strings are preserved via JS. Main and demo nav links open independent pages. Menu transitions support reduced motion, Escape, outside click, and history restoration. Contact form remains local only.

## Design standard
See AGENTS.md for design and technical rules.

## SiteLab brand
Approved logo is traced from the selected artwork and normalized to the site palette. Transparent light-background and dark-background SVGs are in assets/; SVG/PNG browser icons and Apple touch icon use the matching mark. Public deployment remains under /Website/ until a domain is registered and configured. Pre-rebrand source: branch backup-before-sitelab-branding.

The logo is now manually redrawn with smooth vector curves and actual wordmark glyph outlines; the fourth portfolio project uses the restaurant project's real imagery and links to the existing public preview.
