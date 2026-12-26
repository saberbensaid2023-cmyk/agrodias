# AgroDías Community — implementation plan

This is an addition to the existing AgroDías platform, not a replacement or separate product.

## Product scope
- One account system with two account types: worker and employer/company/farm.
- Worker profile: display name, profession, experience, province/municipality, languages, availability and optional short bio.
- Employer profile: public display name and basic business description; company identity checks are a later trust feature.
- Community noticeboard: job search, employer job offers, housing, transport and worker services.
- Moderated topic discussions: rights, companies, housing/transport, seasonal work and benefits.
- Private messages are intentionally deferred until reporting, blocking, abuse controls and privacy workflows are in place.

## Release sequence
1. Backend foundation: Supabase Auth, Postgres schema, row-level security, account deletion and privacy controls.
2. Profiles: worker/employer onboarding, edit profile, public/private contact choice.
3. Listings: create, edit, expire, filter by province and listing type; employers can publish job offers.
4. Discussions: topic feed, replies only after anti-spam and moderation design.
5. Trust and safety: report content, moderation queue, rate limits, block users, terms/privacy, retention and deletion.
6. Private messaging only after the above controls are live and tested.

## Data minimisation and safety
- Never ask for TIE, passport, residence permit, bank details, payroll PDFs or other identity documents for a public profile.
- Contact information is hidden by default and is never required to browse.
- Do not expose email addresses. Do not put user-generated content into SEO pages until moderation and indexing rules exist.
- Validate and rate-limit all writes server-side; client checks alone are not security.
- Only authenticated users can create content. Public anonymous read access is disabled in this initial schema.
- Moderators need a separate trusted server-side role; never let a normal user mark reports reviewed or content as approved.
- Company/employer account type is self-declared in MVP, not proof of legal identity; label it accordingly.

## Technical gate
The current Render deployment is a static site. Real accounts require a connected Supabase project and its URL/public anon key configured as public environment variables; the service-role key must never be shipped to the browser. Apply the migration, configure email authentication and redirect URLs, then build and test the UI against the real project. No fake login or pretend chat should be shipped.

## Existing product protection
All current AgroDías tools, URLs, PWA assets, language support and SEO pages must remain intact. Community navigation is additive and must respect Spanish, Arabic RTL, English and French.
