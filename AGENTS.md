# AsikaGo project instructions

Resume requirements from `docs/AsikaGo_PRD_v1.0.md`, the current Sprint 7 final
ticket breakdown, and `docs/decisions.md`. The final sprint plan overrides
older owners and dates; the Sprint 6–7 breakdown retains endpoint acceptance
criteria. Track this implementation in `ROADMAP.md`.

Use feature branches with AB ticket references. Keep photo storage credentials
on the backend and use the current roadmap rules for document authorization.
Generate OpenAPI and frontend types after changing response contracts. Test
provider boundaries with fake HTTP/storage handlers and report live checks
separately. Record consequential decisions in `docs/decisions.md`.

Migrations run through CI after review and merge. Preserve the existing boundary
for commits, pushes and deployments. Report verified work and remaining blockers
without closing parent stories on the strength of one child implementation.

Keep the local system diagram in ignored `graphify-out/`; verify it is neither
tracked nor staged. Use automatic pagination for documents written for Kei.
