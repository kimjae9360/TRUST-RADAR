# TRUST RADAR Implementation Plan

Goal: executable internal intelligence workspace with honest connection status and production security boundaries.

Architecture: Next.js UI/API, Supabase production repository, local SQLite preview, isolated Python worker.
Tech: TypeScript, Tailwind, shadcn patterns, TanStack Table/Query, Supabase, Python HTTPX/BeautifulSoup/Playwright.
Spec: `docs/PRD.md`.

## Constraints
Korean default; no fake records; source evidence; loopback-only local preview; production membership/RLS; no confidential AI transmission.

## Review focus
- Production without credentials denies access rather than opening local preview.
- Duplicate/canonical URLs and concurrent writes preserve records and versions.
- Malicious URL, redirects, huge response and invalid files fail closed.
- Missing publication/deadline is shown as unknown, never synthesized.
- Empty, mobile, dark, Korean/English and keyboard views remain usable.

## Tasks and interfaces
- [ ] Foundation/config: package scripts, TS/lint/test/build; run install and pin lockfile.
- [ ] Domain/catalog: `Intelligence`, `Source`, `Company`, `Workspace`; test canonicalization, matching and defaults.
- [ ] Repository/auth: `readState`, `mutateState`, `authorize`; test persistence, conflicts and production denial.
- [ ] Collection API: `collect(sourceId)`, fixed official URLs; test dedup/change/error preservation and run actual connector.
- [ ] UI: shared `RadarApp(view)` with Query mutations and TanStack table; browser test navigation, persisted save, filters and themes.
- [ ] Documents/workflows: validated upload, owner access, reports and notifications; test signature validation and authorization.
- [ ] SQL/worker/deployment: migrations, scheduler, extraction, docs; compile Python and test parsers.
- [ ] Final gates: typecheck, lint, unit, E2E, production build; screenshots and fix findings; record exact gaps.

Implementation proceeds under the user's explicit instruction to lead the full build without stopping for account-dependent work.
