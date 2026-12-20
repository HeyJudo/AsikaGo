# AsikaGo Architecture Decisions

Agreed during TE-001 (Project Architecture Setup). Where this conflicts with
the Technical Architecture or Database Design docs, this file wins until those
docs are updated.

## Stack and platform

| Area | Decision | Why |
|---|---|---|
| Auth | Supabase Auth (Google OAuth + anonymous sign-in). ASP.NET only validates the Supabase JWT (ES256, via OIDC discovery). | No OAuth code in .NET. Anonymous sign-in gives guests a real user id for the pre-login assessment (FR-001); linking Google later keeps the same id. |
| Data access | Frontend uses `supabase-js` for auth only. All data goes through the ASP.NET API. | Business logic belongs in the backend (Architecture Principle #1). One door to validate. |
| ORM / schema | EF Core + Npgsql. EF migrations are the only schema owner. Connect via the Supabase **session pooler (port 5432)**. | Typed, idiomatic, one tool. The transaction pooler (6543) breaks prepared statements. |
| Backend layout | .NET 10, Minimal APIs, vertical feature slices. Two projects: `AsikaGo.Api` + `AsikaGo.Tests`. | One backlog story = one feature folder. The roadmap engine is a pure class, unit-testable without DB/HTTP. |
| Frontend | Vite + TypeScript, React Router, TanStack Query, Tailwind + shadcn/ui. API types generated from the backend OpenAPI doc with `openapi-typescript`. | DTO changes break the frontend build, not production. |
| Environments | One hosted Supabase project, `asikago-dev`, serves local dev and the deployed app. No separate prod project. | Academic project with no real users. No Docker required on team laptops. Migrations run only through CI (`migrate-db` job) after a merge to `main`; never run `dotnet ef database update` by hand. |
| Hosting | Frontend on Vercel, API on Render (Docker). | Free tiers, auto-deploy from GitHub. Render sleeps after 15 min idle. `.github/workflows/keep-warm.yml` pings `/health` every 10 min, 07:00-23:59 PH time. Before a demo, run it by hand from the Actions tab. |
| Repo / process | GitHub monorepo, Azure Boards for tickets, GitHub Actions CI, GitHub Flow. | Install the Azure Boards GitHub app; `AB#123` in commits/PRs links the ticket. |

## Branching

- `main` is protected: PRs only, CI must pass, 1 review.
- Branches: `feature/123-short-name` (no `#` in branch names).
- Commit / PR messages reference the ticket: `AB#123`.

## Database changes vs. Database Design Specification v1.0

| Ref | Change | Reason |
|---|---|---|
| D1 | `roadmap_rules` is structured: `category_id?`, `city_id?`, `step_id`, `requirement_id?`, `effect` (include/exclude), `sort_order`. Null = applies to any. | Free-text condition/action would need a string parser. |
| D2 | New `requirement_progress (roadmap_id, requirement_id, is_prepared, updated_at)`. | US-009 had no table. |
| D3 | `business_profiles.business_type` added. | PRD and US-001 collect it. |
| D4 | `user_roadmaps.progress_percentage` removed; computed. | Stored derived data drifts. |
| D5 | Step order lives on `roadmap_rules.sort_order` (copied to `roadmap_progress.sort_order`), not `registration_steps`. | Order can differ per city. |
| D6 | Knowledge-base data is authored as SQL in `database/seed/` and applied through EF migrations. | Reviewed, versioned, reproducible. |
| D7 | `business_profiles` is 1:M in the schema; 1:1 enforced in the app for the MVP. | Multi-business later needs no migration. |
| D8 | MVP scope is Pasig City only. The `cities` table and `city_id` columns stay; only Pasig is seeded, and the QC/Manila seed rows are removed by a new migration (ScopeToPasig). The assessment form has no City field; the backend sets Pasig. Non-Pasig users see a landing-page scope notice and are not blocked. | Narrower research load for Sprint 2, one LGU's rules to verify, and expansion is seed-data only. |
| D9 | `roadmap_rules` gets a nullable `business_type` column (null = any type). Step 1A (DTI) applies to Sole Proprietorship. Step 1B (SEC) applies to Partnership, Corporation, and One Person Corporation. | The first step depends on the business type, and rules can't express that today. |
| D10 | **Replaced by D16.** `GET /api/roadmap` builds and saves the roadmap the first time it is called. Saving the business profile with a **different business type or category** deletes the saved roadmap, and the next `GET` builds a new one. Revisit this in Sprint 4, when step progress exists. | No extra button or endpoint. Nothing is lost yet, because progress tracking (US-011) is Sprint 4. |
| D11 | The US-002 preview is the guest's real roadmap, shown with a "Save your progress with Google" prompt. There is no separate preview endpoint. | Guests already have a real account (anonymous sign-in). |
| D12 | **Line replaced by D20.** Registration status (`Planning` / `Started`) does not change the steps. `Started` users see one line on the roadmap: "Already done some steps? You'll be able to mark them as done soon." | Marking steps done is US-011 (Sprint 4). |
| D13 | `registration_steps` gets `actions` (text, what to do, one action per line) and `condition_note` (text, nullable, for example "Only if your place is newly built or renovated"). Conditional steps (Step 3 mall / Ortigas, Step 4 FSIC for Occupancy) use `condition_note`. **No new assessment fields.** | US-006 needs "actions". Conditions are shown to the user instead of asked. |
| D14 | Only the step list is saved in the roadmap (`roadmap_progress`). Requirements are worked out when the step is opened, from the saved steps and the current rules. | Requirement progress is Sprint 4 (`requirement_progress`). |
| D15 | Keep the 3 categories. No category migration (RS-002-04). Line-of-business clearances are shown as "If your business is a ...:" requirements under the user's category. | Category doesn't change the step list. More categories wouldn't fix line-specific rules. |
| D16 | Replaces D10. Changing business type or category no longer deletes the roadmap. The backend rebuilds the step list in place: steps still in the new roadmap keep their status, removed steps are dropped, new steps start as `NotStarted`. `requirement_progress` rows are kept. | Progress exists now. Most steps survive a category change, so wiping them loses real work. |
| D17 | The user marks a step done or not done. Only `NotStarted` and `Completed` are stored. "In progress" is worked out: at least one document is checked and the step is not done. Checking every document does **not** finish the step. | A step is done when the office visit is done, not when papers are ready. D4: don't store derived data. |
| D18 | Progress percentage = completed steps ÷ total steps, rounded down. The "next step" is the first step that is not done. Both are computed, never stored. | One clear number. D4. |
| D19 | A checked document only counts if the requirement is still in the user's roadmap under the current rules (D14). Rows for requirements that no longer apply are ignored, not deleted. | Seed updates can't produce wrong counts, and nothing needs a cleanup job. |
| D20 | **Started line updated by D38.** D12's line becomes "Already done some steps? Open a step and mark it as done." Guests see the existing Save with Google banner on every screen where they can check something. | The feature now exists. A guest's checkmarks are lost if they never link Google. |
| D21 | AI provider is OpenAI, not Gemini. One model for every task, set in config as `OpenAI:Model` (`gpt-6.1-terra`). Calls use the Responses API with `store: false`. Key in `OpenAI:ApiKey` (user-secrets locally, Render env var deployed). Guardrails: per-user and per-IP rate limits, 1000-character input cap, `max_output_tokens` on every call, 15 s timeout, one retry only on OpenAI's 503 overload, strict JSON schema for extraction, model output re-checked against the database. Tests use a fake HTTP handler. Design: `docs/superpowers/specs/2026-10-27-openai-migration-design.md`. | $50 of OpenAI credits on hand. No training on API data. Structured outputs, transcription and live voice under one key. |
| D22 | The assistant (US-013) is one chat, opened from the roadmap, step pages and My Business. Each question sends the user's whole roadmap (steps, documents, conditions, offices), their progress, and the step they opened it from, if any. Answers come only from those rows. Otherwise the assistant says it doesn't know and points to the office. Prompt order, most fixed first: instructions, roadmap, progress, current step, chat history, question. `prompt_cache_key` is the user id. The chat remembers the open conversation only: the browser sends the last 6 messages, the backend stores nothing, and OpenAI stores nothing (`store: false`, no `previous_response_id`). Guests can use it, with the D21 limits. | Questions span steps ("Which step needs a barangay clearance?") and come up anywhere, including in line at the office. Follow-ups ("Saan yun?") need the last messages. A history table would keep personal questions for no user gain. A question costs about $0.003, and guests are the people deciding whether to sign up. |
| D23 | New `offices` table: `step_id`, `city_id?` (null = any city, as D1), `name`, `access` (`Online` / `InPerson`), `address?`, `website?`, `hours?`, `phone?`, `email?`, `maps_url?`, `source`, `is_verified`, `checked_on`. A step can have several offices (Step 5 has 4 BPLD branches). Seeded from `docs/research/offices-pasig.md` as SQL through an EF migration (D6). Unverified rows are seeded and shown with "Confirm before you go." Step detail returns the step's offices. The embedded map stays US-015 (Sprint 6). The Google Maps link covers it for now. | The research is done. The assistant needs office data to answer "Where?" and "What time?". A note on unverified rows beats hiding them. |
| D24 | D21's "one model for every task" covers text. Transcription uses `OpenAI:TranscribeModel` and talk mode uses `OpenAI:VoiceModel`, both in config next to `OpenAI:Model`. Same key, same guardrails, same `store: false` where the API offers it. | Text models can't transcribe or speak. One key and one place for model names stays true. |
| D25 | Talk mode (US-016) is the first direct browser-to-OpenAI connection. The backend creates a short-lived client secret for each session with the instructions, the US-013-BE-02 context and the session limits already set. The browser connects over WebRTC with that secret only. The real key never reaches the browser. Checking a document from voice goes through the existing US-009 endpoint, never directly. | The design doc requires its own entry. The client secret is the only way to give the browser voice without the key. |
| D26 | Document photos (US-010) are stored in a private Supabase Storage bucket, `document-photos`. Only the backend talks to Storage, using the service role key read from config `Supabase:ServiceRoleKey` (Render env var `Supabase__ServiceRoleKey`, user-secrets locally). New table `document_photos (id, roadmap_id, requirement_id, storage_path, content_type, size_bytes, created_at)`. The browser gets short-lived signed URLs to show photos. JPEG, PNG or WebP, 5 MB at most per photo, up to 5 photos per document. Google users only: guests see "Sign in with Google to save photos." | Keeps "all data goes through the ASP.NET API" (decisions, Data access). Supabase Storage is already in the stack, with no new service or bill. Some documents have several pages (a lease contract), so one photo isn't enough. A guest's photos would be lost if they never link Google, and their files would take up storage. |
| D27 | Description step (US-012-FE-01, PR #88) shipped five approved differences from AB#126. 1. **Loading copy:** shows "Reading what you wrote..." and "This takes a few seconds." instead of "Binabasa ang description mo...", and the button reads "Fill in my answers". 2. **Manual choices kept:** a business type or category picked by hand survives Skip and repeat extractions. Only AI-filled answers are cleared. 3. **Quiet line only on unanswered fields:** the fallback line ("We couldn't tell from your description. Please choose below.") is hidden when the field already has a manual answer. 4. **Privacy line:** shows "AI uses your description to suggest answers. We don't save it to your business profile." instead of the mockup's "We only use this to fill in the form. We don't save it." 5. **Extra handling:** whitespace-only input shows "Write a few words about your business, or skip this." and sends nothing. The call has a 20 s timeout with no retry. Skip stays enabled during extraction and aborts it. 400 and 401 responses also fall back quietly. | Loading and button copy match the merged US-012-UI-01 mockup (PR #63, AB#125). Keeping manual picks and hiding the fallback line on answered fields avoids wiping or contradicting the user's choices. The privacy line states clearly that AI reads the text and it is not saved to the profile. The extra handling covers empty input, slow calls, mid-call Skip, and auth or bad-request errors without blocking onboarding. |
| D28 | On All documents (S7-UX-02, AB#153), the "N of M ready" and per-step "missing / ready" counts are computed in the frontend from `docs.steps` with no API change: `total` counts standard documents plus any "Only for some businesses" documents (names starting with `If your business`) the user checked; `ready` counts all checked documents (D19 unchanged). Unchecked "Only for some businesses" documents are left out of `total` and shown under the bar as `+N only for some businesses` when `N > 0`. Step progress (D18) is unchanged because it counts steps, not documents. | Most line-of-business clearances do not apply to a given user; counting all of them in the denominator makes progress look artificially low and hides what is actually still missing. |
| D29 | Transcription (US-017-BE-01) measures each recording's length on the server with `ffprobe` from FFmpeg, an approved exception to the no-new-packages rule (approved by Jude, team lead, December 6, 2026). Audio is piped through stdin only, with a 5 s timeout and bounded output. Recordings over 60 s (100 ms encoder padding allowed) are rejected. The 600 s per-user daily allowance is reserved before calling OpenAI and kept on failure, in memory like D21's limits (resets on restart, move to a shared store before running several API instances). Audio stays in memory and is never stored or logged. Docker and CI install FFmpeg. Developers install it locally (README, Prerequisites). | A length sent by the browser can be faked, so it can't enforce the 60 s limit or the daily cap that protects OpenAI credits. A custom WebM/MP4 reader is too much code for one endpoint. The 2 MB cap alone allows about 8 minutes of audio. |
| D30 | S7-UX-06 (AB#157) adds `jiggicons-react` for status icons, free icons only, an approved exception to the no-new-packages rule (approved by Jude, team lead, December 7, 2026). Step icons use animate-ui Lucide icons copied in with `shadcn`. Sound plays only when a step is marked done. A 15 ms vibration plays on Android. Both respect reduced motion for movement. | Animated, audible status feedback makes progress feel rewarding. The free set's runtime is about 12 KB gzipped. Sound is synthesised in the browser, with no audio files. |
| D32 | Narrows D26: only documents with something to photograph take photos. `requirements.allows_photo` (default true) is false for 11 rows that are only a fact, a contact detail or a fee: "Filipino citizen", business names, email and mobile, company name, and the 7 fee rows. An item that is partly a paper keeps photos. The API returns `allowsPhoto`, both document screens hide the photo area when it is false, and uploading to one of these returns 400. The flag is set in its own migration, not in `001_pasig_knowledge_base.sql`, because an older migration runs that file before the column exists. | "Add photo" on "Filipino citizen" or a fee has nothing to photograph and confuses users. Defaulting to true means a new document never loses photos by accident. |
| D34 | Extends D28 to the API and every document screen (S7-UX-08, AB#162) with no schema or DTO change: `RoadmapData.CountDocuments` applies D28 (standard documents plus checked `If your business` documents) to `RoadmapStepResponse.RequirementCount` and `DocumentsResponse.TotalCount`, and `StepDetailPage` uses `computeStepDocumentCounts` (same as All documents) plus the `+N only for some businesses` note. D17–D19 are unchanged. On My Business, `Registration Status` is derived from roadmap progress (`All steps done`, `In progress`, or `Not started`, using the onboarding `Started` answer only before roadmap progress exists) rather than showing the static onboarding value. | Computing D28 only on All documents caused the roadmap link (`1 of 57`), step detail (`0 of 15`), and All documents (`1 of 52 + 5 conditional`) to disagree for the same roadmap, and showing `Planning` beside `100%` contradicted completed progress. |
| D35 | Users can mark a document that only applies in some cases as "Doesn't apply", with a reason (S7-UX-10, AB#164). `requirements.may_not_apply` (default false) is true for the 24 rows whose own text, or their step's condition note, says when they apply: the 4 standard step 4 documents and its fee, and the conditional SEC, step 3, step 5, step 8, step 9 and BIR rows. `requirement_progress.not_applicable_reason` (up to 200 characters) holds the reason. `PUT /api/roadmap/requirements/{id}/not-applicable` takes `{ reason }`; `null` makes it apply again, a blank reason or a row that always applies returns 400. A document that doesn't apply counts in neither ready nor total on the roadmap, the step and All documents, extending D28 and D34. Marking a document unchecks it, and checking it clears the reason. Per D19, a reason is ignored if the row's flag is later turned off. Both flag and reason are set in migrations, not in `001_pasig_knowledge_base.sql`. The Ask assistant does not see reasons yet. | Step 4 now lists the 5 documents the BFP asks for, so a home store in an old house saw 5 missing papers it will never need. Letting the user say so, with a reason, keeps counts honest without a new onboarding question. Only flagged rows can be marked, so a required document can't be hidden. |
| D36 | Refines D23 for Step 2 barangay offices and unverified office cards (S7-UX-09, AB#163) with no schema or DTO change: because `pasigcity.gov.ph` does not publish verified hall addresses or business-clearance hours for all 30 Pasig barangays, individual third-party barangay hall entries and Barangay San Antonio's single-barangay hours are not shown as citywide fact. Step 2 pairs the generic unverified `Barangay hall` row (with `hours = NULL` and a link to the official Pasig City Government Directory) with two verified Pasig City fallback contacts — Community Relations and Information Office (CRIO — Barangay Affairs) and Liga ng mga Barangay (LNB) Pasig — shipped via a data-only EF migration (`database/seed/002_pasig_offices.sql` stays untouched). Because Ask reads `step.Offices` from the database, it automatically receives these verified fallback contacts when users ask for a specific barangay hall. In `WhereToGo`, unverified cards tell the user how to confirm (using `Contact` below, or a verified fallback contact in the same step) instead of showing a dead-end "Confirm before you go." | Showing one barangay's hours on a generic card or repeating unverified aggregator listings risks sending business owners to the wrong address or at the wrong time, while a dead-end warning left both the Step 2 card and Ask with no practical next action. |
| D38 | Replaces the `Started` line of D12/D20 (S7-UX-12, AB#166) with no schema, API, or package change. When a `Started` user opens a roadmap with zero completed steps and has not dismissed the prompt, the roadmap asks "Which of these do you already have?" with one checkbox per document a person can hold, grouped as Business registration (DTI or SEC), Pasig City (barangay clearance, Certificate of Conformance, FSIC for Occupancy, business permit for the current year) and BIR (Form 2303). Each has a one-line description of the paper. The business permit stands for steps 5 to 9. Ticking it also ticks DTI/SEC, the barangay clearance and the CoC, says so, and lets the user untick them; no other document ticks another. Below the buttons the user sees which step they will start at. Confirming marks the chosen steps done through `PUT /api/roadmap/steps/{number}/status` without touching documents (D17). "None yet" or confirming hides the prompt for that roadmap in browser `localStorage`, so it does not sync across devices. The D20 line stays for anyone who skips it. `Planning` users see no change. | The 10 step names were not papers people recognise (a Tax Order of Payment), and the step order is not a chain of requirements: BIR Form 1901 (Oct 2025) asks for DTI only if trading under a business name and no business permit or barangay clearance, so online sellers hold DTI and BIR without city permits, and Pasig's sari-sari Special Permit (BPLD Citizen's Charter 2025, Ordinance 54 s. 2022) needs a barangay clearance without DTI. A regular Pasig business permit does require DTI/SEC, the barangay clearance and the CoC (BPLD and CPDO Citizen's Charters 2025). Checked 2026-12-13. |
| D39 | Refines D27 for the Describe step (S7-UX-13, AB#167) with no API or package change. When `POST /api/assistant/extract` succeeds but returns `null` for both `businessType` and `categoryId`, onboarding stays on Describe, keeps the user's text, and shows "We couldn't tell your business type or category from that. Add what you sell and who owns it, or skip." near the textarea. If at least one field is returned, onboarding continues to Name as before. Timeouts, aborts, and 400/401/network errors still fall back quietly and continue to Name (D27 item 5 unchanged). | Advancing to Name when the AI could not read either field hid the failure until the Type step, forcing the user to go back to rephrase. Staying on Describe lets them add details or skip right away while preserving non-blocking fallback on technical errors. |
| — | `users` becomes `profiles`, keyed by `auth.users.id`; `auth_provider` dropped (Supabase stores it). | Supabase Auth owns identities. |
| — | `roadmap_progress` rows are a snapshot of the generated roadmap. | Research updates don't silently change a user's existing roadmap. |

## Backend implementation notes, December 7, 2026

### AB#139 implementation notes (December 7, 2026)

The backend uses Supabase Storage's REST API through `IPhotoStorage`; no new
package. `Supabase:ServiceRoleKey` stays server-side. The EF migration provisions
the private bucket, its 5 MB/MIME limits, and metadata RLS without browser access
policies. It does not remove the bucket on rollback, to avoid deleting files.
Photo foreign keys restrict deletion of referenced roadmaps/requirements so
metadata cannot disappear before storage cleanup. Profile changes still keep
the roadmap in place (D16).

A PostgreSQL roadmap row lock covers the photo count and insertion so parallel
uploads cannot exceed five. Upload compensation removes a newly uploaded object
if signing or metadata save fails. An uncertain commit preserves the object and
logs its photo id for reconciliation; deletion keeps metadata when Storage fails,
so it can be retried. No document checkmark changes when a photo is saved.
Content validation identifies JPEG/PNG/WebP signatures; it does not decode or
re-encode images. Live Storage and PostgreSQL concurrency checks remain pending.

### D31: AB#145 approved GPT-Live transport (December 7, 2026)

The successful AB#132 pre-check uses `gpt-live-1` with `POST /live/sessions` and
server-side SDP exchange (`tools/voice-precheck/server.mjs`). AB#145 and D25
describe a Realtime client-secret response instead. The current
[Live session API](https://developers.openai.com/api/reference/resources/live/methods/create)
and [Realtime client-secret API](https://developers.openai.com/api/reference/resources/realtime/subresources/client_secrets/methods/create)
have different connection contracts. Krystelle approved retaining the tested
GPT-Live flow. This replaces D25's client-secret exchange: the API accepts an
SDP offer and returns only an SDP answer plus `maxDurationSeconds: 180`.
The key stays on the server; media still travels browser-to-OpenAI.

The shared text-chat grounding is supplied to Live and its Responses delegation.
The latter uses the existing `OpenAI:Model` and one strict `check_document`
tool with the current user's requirement ids. The frontend confirms the action,
calls the existing authorized document endpoint, and reports the result through
the data channel. Only tool-result/resume events are allowed from that channel;
it cannot replace session configuration. Session storage is explicitly off.

The Live creation API has no configurable three-minute duration field; AB#146
must close its connection after the returned 180 seconds. Three session start
attempts per UTC day are reserved atomically in memory, including failed calls.
Session creation is never retried because a lost response may hide a successful
paid session. This is an exception to D21's overload retry. Move the limit to a
shared store before running multiple API instances. Voice stays off by default.
The delegated model/tool flow still needs live QA; the earlier pre-check tested
basic conversation only. Frontend contract: `docs/design/US-016-backend-contract.md`.

### D33: Piko plays the Rive keyframes without the Rive runtime (December 12, 2026)

The approved mascot, Piko, comes from `docs/design/piko/scene.rml`. A script
(`frontend/scripts/piko-export.mjs`) turns it into `piko-data.ts`, and the
`Piko` component plays it as plain SVG with the Rive state machine's own
easings and blend times. This costs 12 kB gzipped instead of the Rive runtime
and a `.riv` file, and keeps reduced motion and sizing in our hands. Edits go
in `scene.rml`, then `node scripts/piko-export.mjs` in `frontend/` (the tests fail while the data
is stale). Piko appears in onboarding, the Ask chat and the step-done
celebration. Every step done plays the big cheer at a modest size with a random
cheer line (never the same twice in a row) and a confetti burst around Piko; the
last step says "You made it to Biz!", after the tagline, and fills the screen
with a burst and a rain in the same colours.

This replaces S7-UX-05 (AB#156)'s "short celebration on step detail (under 1 s)".
The cheer runs 3.2 s, the length of Piko's Rive big cheer, over a soft cream
backdrop. It takes no taps, so it delays nothing, and it still does not play
with reduced motion. The rest of AB#156 is unchanged.

### D37: Form downloads and Ask sources (AB#165, December 13, 2026)

Step detail, All documents and Ask use the same nullable `formUrl` on a
requirement. Only the three blank form IDs with dated official PDF sources
qualify. Several other documents cite those PDFs as evidence.

D22 now includes one additional dated source reference on either BIR route.
Its name summarizes RR 15-2024 and its URL supplies the citation. It creates
no task or progress entry. Processing targets and fees stay with the applicable
steps and requirements. Ask omits unsupported barangay rates and conflicting
fire estimates while those rows are under separate review. See the
[source checks](research/fees-and-online-sellers.md).

### D40. My Business folder and Piko companion (AB#97 follow-up, December 14, 2026)

The folder contains the editable profile. Category artwork uses the existing category and does not require uploaded logos. The adjacent panel shows the roadmap count, status and next action together. Keep the percentage and accessible count from the API. Registration details disclose milestones and the full roadmap. The existing Account menu holds email and creation date. Chat follows the panel in the page flow so it cannot cover the next action on short screens.

Use D33's face artboard beside the dialogue. Piko reacts once when he first comes into view, with one of five reactions chosen from roadmap progress: not started, early, middle, near done and complete. Each stage has six lines that use the real counts and next step name, and the same line is not shown twice in a row on one device. Tapping the folder pulls the card up out of the sleeve, then opens it in a larger reading view. Closing reverses the path. Edit details stays a separate link. Reduced motion uses the still pose and skips the folder movement. Full-body celebrations and chat retain their own cues. The count describes roadmap progress, not official approval.

### D41. Preset business logos and a tilting card (AB#97 follow-up, December 14, 2026)

Owners without a logo can pick one of 12 preset logos, 4 per category, in the opened business card ("Choose a logo"). Their own category is listed first, and "Category art" goes back to the default emblem. The backend stores only the preset name in `business_profiles.logo_preset` (nullable, max 40) through `PUT /api/business-profile/logo`, and rejects any name outside `BusinessLogos.Presets`. The SVGs ship with the frontend in `src/assets/logo-presets`, so no storage bucket or upload is needed. Uploading an owner's own logo stays out of scope until after the demo and would reuse D26's private bucket pattern.

The opened card tilts toward the mouse, or follows a finger drag on phones, and springs back flat on release. Reduced motion keeps it flat. The card's shine is white, not gold, so gold stays on the emblem and folder.

### D42. Dictation on the assessment description step (AB#143)

The user can keep typing, submit, or skip while the browser asks for microphone access. Any of those actions cancels that recording attempt, including a late permission grant. Recording and transcription temporarily lock the box. Skip releases the microphone or aborts the upload.

Spoken words append to the existing tab-local draft. At 1,000 characters the mic stays disabled until there is room. Partial fits and silence get feedback. The privacy line distinguishes the draft from the saved business profile and recording. The daily audio allowance and other request limits get distinct messages so users know when they can try again.

### D43. Freeze moves to December 18-20 (December 15, 2026)

The code freeze starts December 18 instead of December 15. December 15-17 is open for UI/UX polish, merged with green CI and one review as usual. From December 18 to 20 the Sprint 7 freeze rules apply: only fixes on the demo path, and the rehearsal on the live URL. The demo stays on December 21. Why: the team lead wants to land more UI/UX changes before the demo, and three freeze days still leave room for the rehearsal.

### D44. Landing page direct SVG animations instead of Rive runtime (December 15, 2026)

The redesigned landing page uses the authored Rive illustrations (`docs/design/landing/rive/` and `docs/design/landing/rive-river/`) as direct inline SVGs animated with GPU-composited CSS keyframes, React pointer tracking, and `motion/react` — with no `@rive-app/canvas-lite` runtime or `.riv` binaries shipped to the browser. Publishing both `.riv` files locally on the Student workspace still embeds Rive's ~6-second opaque black splash screen on every canvas (~17 canvases on the page). Keeping all motion in SVG + DOM (matching D33's zero-runtime approach for in-app Piko) eliminates the splash watermark, drops ~630 kB of WASM and `.riv` payload, preserves the hero river drift/ferry/birds, Piko's pointer-tracking eyes, idle glances/blinks/ear twitches, click expressions (`laugh`, `wink` with paw wave, `surprise`), wheel spin, and town ambient loops, pauses off-screen loops via `IntersectionObserver`, and freezes cleanly under `prefers-reduced-motion`.

### D45. Dictating chat questions and reading answers aloud (AB#144)

Guests and Google users share the same controls. Dictation appends to the editable draft. Typing or sending while microphone permission is pending cancels the attempt. During recording and transcription, Cancel or Escape restores the draft and its focus. Closing the sheet discards pending audio work.

Read aloud plays one complete answer at a time. It speaks phone numbers and email addresses in full and shortens web links to their domain. Starting the mic, sending a question, retrying, or closing the sheet stops playback. Typing can continue during playback. A playback failure leaves the answer available to retry. Speech uses the browser's Filipino voice when available and its default otherwise.

### D46. Talk mode in Ask (AB#146, post-demo)

Ask starts Talk for an eligible Google account using D31. Starting Talk stops read-aloud and waits for dictation or a streaming text answer to finish. The text draft and conversation return when Talk ends. A voice-session 404 refreshes account eligibility because the current step or roadmap can also cause it.

During conversation, ten seconds of silence shows a warning and fifteen ends the session. Reading a document confirmation pauses the silence timer. The three-minute deadline always runs. Leaving the page, hiding it, or locking the phone releases the microphone and peer connection.

A document check requires an on-screen choice naming the current roadmap document. An already-prepared document needs no write. An approved write can finish after audio ends. If its response is lost, read the checklist again and show the verified state. Only acknowledged new checks count toward the session total. The Sprint 7 demo keeps the existing mic and read-aloud fallback.

### D47. Talk mode merges during the freeze (December 18, 2026)

AB#146 merges on December 18, during the D43 freeze and after the December 12 hard stop in the Sprint 7 final plan. The team lead approved the exception. Merging does not turn on `OpenAI:VoiceEnabled`, which stays off until the AB#147 live QA passes.

### D48. Object-oriented backend for the course rubric (December 20, 2026)

The course requires visible OOP principles. Progress entities (`RoadmapProgress`, `RequirementProgress`) change only through their own methods, with private setters, so rules such as D35 live on the entity. Endpoints depend on the abstract `PikoAssistant`. `OpenAIClient` and `FakePikoAssistant` inherit from it, and the app picks one per request instead of checking fake mode inside each OpenAI call. `OpenAIClient` keeps its name because tests replace its HTTP handler by that name. No schema or API change.

### D49. Release 1 builds during the freeze (December 20, 2026)

Release 1 ("Kaya ko pala ito") merges on December 20 and 21, during the D43 freeze. The team lead approved the exception. It adds:

- An English and Filipino switch in the signed-in top bar, remembered on the device. "Filipino" means everyday Taglish per `docs/translation-guide.md`. The landing page and the Piko assistant stay English.
- A roadmap Journey Card that replaces the separate progress card, next-step row and items-left line. It shows the same information. The planned Today screen was dropped because it duplicated the roadmap.
- Shop tiles on the onboarding intro. A tile fills type, category and logo, then jumps to Review. "My business is different" keeps the describe path.
- Smart document reuse. A static map in the backend links requirements that are the same physical document, so marking one ready marks it ready in every step. It needs no migration.
- Annotated samples for the valid ID, DTI certificate and cedula, from `docs/research/document-samples.md`. The barangay clearance and proof of address get checklists instead, because no reliable template exists.

The work has no Azure Boards tickets. The team lead chose not to create them.

### D50. Release 1 demo fixes merge during the freeze (December 20, 2026)

Five demo-path fixes for Release 1 merge on December 20 during the D43 freeze; the team lead approved the exception. They count pre-Release-1 shared documents as ready in every sharing step at read time without a migration, raise the inactive English/Filipino switch label contrast to WCAG AA, align the Account menu button's accessible name with its visible label in both languages, translate the guest "Sign in to add photo" button, and localize `formatCheckedDate` to `fil-PH` / `en-PH`.

## Doc drift to fix

Backlog v1.1 moved US-002 (Preview) to Should Have and US-014 (Offices) to
Could Have; the PRD still lists the old priorities. The backlog wins.

The PRD, Tech Architecture, DB Design Spec, Backlog and README were updated in
place for D8 (Pasig-only MVP).
