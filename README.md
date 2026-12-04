# Professional portfolio and CV

ES/EN are the only published languages. Edit i18n/es.json and i18n/en.json as complete editorial sources; shared contact details are in i18n/contact.json. Archived locales, prior PDFs and evidence are retained in Git but excluded from the public dist output. No employer/client names or secondary WhatsApp in active public content.

## Review workflow
1. Create a review branch; do not push directly to main.
2. Install with npm ci and npx playwright install chromium.
3. Run npm run build:cv (generates both PDFs, social PNG and release manifest).
4. Run npm run build (fails if the CV/source hashes are stale; stages only approved files in dist).
5. Run node scripts/test-axon.mjs.
6. Commit generated files with source changes and review PR. On audit/cv-contact-review, Prepare reviewed CV release performs these steps and commits only to that review branch. Production merges require explicit approval.

The SEO indexation setting is approved for production. CSP is Report-Only pending browser validation; other security headers are enforced. Git history and archived files are not anonymized by this change; do not treat a public repository as confidential.

Pending: verify new LinkedIn URL before changing i18n/contact.json; external URLs and missing evidence; replace FireCal screenshot with clean evidence; confirm academic expected graduation date. Internship ended in November 2026 (owner-confirmed). BlackAlpaca's rank 20 and 4,685 points are supported by the final scoreboard screenshot supplied by the owner (12–14 Nov 2026). The owner confirms Cyber Apocalypse rank 133 and 133 challenges solved with AQP-TEAM.

Public CVs in `cv/Manuel-Vilcazan-CV-{es,en}.pdf` omit the telephone number. The web and active locale sources also omit the telephone number; this is not retroactive redaction of Git history. Update LinkedIn, email, TryHackMe and HTB via `i18n/contact.json` before rebuilding. Review unresolved factual details in `EVIDENCE.md`.
