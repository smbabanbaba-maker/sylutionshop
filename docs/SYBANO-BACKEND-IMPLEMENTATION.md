# SYBANO Backend Implementation / Production Gate

## Infrastructure status (29 November 2026)
- Frontend: Next.js deployed on Vercel for `https://sybano.com`; current live experience is a local-browser demo.
- GitHub: `smbabanbaba-maker/sylutionshop`.
- Supabase connector is connected, but its only existing project is **Bebe26**; do **not** touch that project for SYBANO.
- A dedicated SYBANO database **has not been created**. Supabase quoted **$0/month** for an additional project, but requires cost-confirmation authorization before creation.
- Vercel `sylutionshop` has zero project environment variables, so frontend is **not** connected to a live Supabase backend.
- `supabase/schema.sql` contains an isolated *draft schema*, not an applied migration and not a tested production database.

## Critical path
1. Authorize Supabase's quoted $0/month creation of a new project in the existing organization.
2. Create project named SYBANO, inspect until ACTIVE_HEALTHY, and inspect for existing objects (avoid overwriting).
3. Review SQL with current Supabase security guidance, apply in isolated project, and verify all tables have RLS enabled, no dangerous public grants, and owner isolation works for browser roles.
4. Configure Supabase Auth: domain redirects `https://sybano.com/auth/callback`, site URL `https://sybano.com`, email confirmation, rate limits, and approved authentication providers.
5. Configure *only* `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (publishable, NOT secret) on Vercel; keep service-role/secret keys out of browser bundles.
6. Add pinned `@supabase/supabase-js` and `@supabase/ssr` dependencies with a committed lockfile; implement secure cookie-based SSR auth, sign-up/sign-in/sign-out/reset, and server-side verified session checks.
7. Replace localStorage-based demo workflows **incrementally** after tenant-isolation tests. Do not present a demo flow as an authenticated operation.
8. Implement protected owner-scoped create/edit/publish product workflow, secure media uploads, authenticated two-party messaging and RFQ delivery, and auditable quotation/order states.
9. Implement privileged verification and admin operations using server authorization (MFA/RBAC), not editable user profile fields.
10. Run e2e and security tests, accessibility/mobile QA, backups, and legal/privacy review before removing demo disclaimers or allowing real transaction claims.

## Safety and payment model
- SYBANO does not hold or guarantee buyer-seller purchase funds; payments are direct outside SYBANO.
- Do not allow users to self-award verified status, published products, paid orders, or staff roles.
- KYC files should not be collected until private storage, consent, restricted access, and retention/deletion procedures have been reviewed.
- Existing `sylution_demo_*` localStorage data remains browser-local and is **not** automatically migrated across domains or to Supabase.
- Never delete or migrate existing Bebe26 tables or user data.

## Validation checklist
- Unauthenticated browser cannot read private draft products, RFQs, conversations, messages, reports, or KYC.
- User A cannot read, update, or delete User B data, regardless of submitted user IDs.
- Buyer cannot edit supplier listings; supplier cannot impersonate buyer in a conversation.
- Owner cannot set verification_status or status='published' using public publishable key.
- No service_role, secret key, or database password in GitHub or NEXT_PUBLIC variables.
- Confirm email signup, login, reset, logout, and protected route behavior in separate browsers.
- Product image uploads persist after refresh; cross-device publishing and messaging work.
- Domain and certificates healthy; canonical metadata and product sharing use sybano.com.
