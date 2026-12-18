# AB#146 Talk mode in Ask (US-016-FE-02)

- [x] Implemented the Google-account and feature-flag gate, D31 WebRTC connection, interruption, countdown, silence warning, and text-chat fallback on the existing ticket branch. D46 records the approved interaction decisions.
- [x] Confirm document checks against the current roadmap, update the checklist through US-009, and return the result to Live. A confirmed write can finish after the microphone stops. An uncertain write is verified against the checklist before showing its outcome.
- [x] Added typed daily-limit handling, two-sample microphone detection, a single Talk announcement region, confirmation focus and reduced-motion speaking rings. Browser recheck pending.
- [x] All 263 frontend tests, 271 backend tests and both builds passed. Twenty-one Talk tests use fake service and media handlers. The acceptance recheck caught a save acknowledgement delaying the silence timeout. The regression test confirms a save at nine seconds preserves the ten-second warning and fifteen-second close. Lost-response tests also verify that the visible checklist refresh follows the verification read. Lint passed for the changed frontend files.
- [x] Checked the roadmap Ask sheet at 360 px and 1280 px in Chromium with synthetic audio, fake HTTP and a local WebRTC peer. Verified one PUT for a duplicated tool call, the refreshed roadmap count, Escape, microphone release, draft and focus restoration, 404 and 429 recovery, sending a typed question, and gating during streaming and dictation. Guest and flag-off fixtures hid Talk. The local peer check used host ICE candidates with mDNS disabled in the test browser.
- [ ] AB#147 live QA on physical devices with a Google account and the provider. Verify audible interruption, tool delivery and resume, silence and three-minute cutoffs, backgrounding, and microphone release. Talk remains a post-demo follow-up. Parent US-016 (AB#110) remains open.

# AB#144: mic and read aloud in chat (US-016-FE-01)

- [x] The chat mic sends an authenticated recording to `/api/assistant/transcribe`. Its transcript appends to the editable question. Sending requires an explicit user action.
- [x] Complete answers have browser-based Read aloud with Filipino voice selection and default-voice fallback. Playback and dictation follow D45.
- [x] Verified both features in Chromium on the roadmap at 360 px with a guest session fixture and 1280 px with a Google session fixture. Checks used synthetic microphone input, fake HTTP and fake speech synthesis. They covered edited sends, late mic permission, cancellation during recording and transcription, playback failure and retry, and exclusion of cut-off answers. Frontend tests passed (234).
- [x] Reproduced and fixed playback restarting when Enter followed Escape during the sheet’s close animation. Both session fixtures passed the regression check, preserved the draft after a daily-limit response, and showed the transcription placeholder while the upload was pending.
- [x] PR #121 review fixes passed 239 frontend tests and the production build. A guest Ask chat fixture verified synthetic dictation, simulated late Filipino voice selection and cancellation on close.
- [ ] Physical Android/iOS audio, live account and provider checks, and review. Parent US-016 (AB#110) remains open.

# Landing page revamp (S7-UX-18)

- [x] Show Pasig business registration steps, example previews, guest access and the animated town (D43, D44).
- [ ] Confirm the Google round trip and test on a physical Android phone before demo sign-off.

# Roadmap step document summary (follow-up to AB#153)

- [x] Replace the summed roadmap document count with a plain remaining count for the matching `nextStepNumber` (`N items left for this step`, singular `1 item left for this step`, `No items left for this step` when requirements are all prepared, omitted when there are no requirements, no next step, or missing/invalid counts) stacked below the next-step button on all widths, followed by a separate `View all documents` link to `/roadmap/documents`.
- [x] Keep the All documents screen and totals unchanged, and expand `frontend/tests/documents.test.ts` with regression coverage for numeric strings, singular/plural/zero, clamping, zero requirements, completion, and missing data.
- [x] Checked the combined roadmap at 360 and 1280 px in Chromium with sample data. Parent story remains open.

# AB#143: mic on the assessment description step (US-017-FE-01)

- [x] Record up to 60 seconds, submit one authenticated WebM or MP4 file, and append the editable transcript to the existing draft. Skip cancels. Typing or submitting during the permission prompt discards a late grant (D42).
- [x] Preserve typing and show a quiet message on microphone, network, transcription, or rate-limit errors. Handle silence and the 1,000-character limit.
- [x] Frontend production build and 230 frontend tests passed. Recorder tests cover both upload formats, track release, and late permission. At 360 and 1280 px, Chromium guest checks with synthetic audio and fake HTTP covered the full 60-second cutoff, transcript editing, multipart authentication, Skip, timeout and error feedback, and typing when recording is unsupported.
- [ ] Review, physical Android/iOS microphone checks, and live transcription. Parent US-017 (AB#111) remains open.

# My Business folder and greeting (follow-up to AB#97)

- [x] Use a responsive folder, category emblem and edit link. Keep the category fallback for unnamed businesses.
- [x] Show the step count, next requirement and face-only Piko greeting. Keep registration details expandable and account information in the existing menu.
- [x] Piko reacts to progress with five face reactions and varied lines. Tapping the folder pulls the card out into a reading view and tucks it back on close.
- [x] Owners pick one of 12 preset logos from the opened card (D41). The opened card tilts with the mouse or a finger and has a white shine with the owner name and join date.
- [x] Verify the new greeting, reduced motion and cached roadmap states with frontend tests and local browser fixtures. Check 320, 360, 390, 768, 1024, 1280 and 1440 px.
- [ ] Review with the product owner and verify with live accounts. Parent story remains open.

# Guest roadmap and document fixes (S7-UX-17)

- [x] All documents (#31) shows completed step names on up to two lines with counts aligned to the first line. All ten retail steps fit at 360 px.
- [x] Completion (#33) explains that document checkmarks are for preparation and do not affect registration.
- [x] Route map (#35) lifts the parked pin above the stop number. The drive to Biz still ends on the road.
- [x] My Business (#39) uses the category when the name is blank and omits the empty logo.
- [x] Requirements (#42) keep specific conditions and drop the redundant category badge and explainer. The API still returns `appliesTo`.
- [x] Checked the guest flow at 360 and 1280 px.
- [ ] Review.

# AB#170: guest banner and photo button say what they mean (S7-UX-16)

- [x] Banner fits (#24): the phone text "Don't lose this." shows in full at 360 px on the roadmap, a step and All documents.
- [x] Photo needs Google, said up front (#30): guests see "Sign in to add photo" with a lock. Google users keep "Add photo". SSR tests cover both.
- [ ] Review by Keisuke.

# AB#169: Ask answers that are short, plain and clean (S7-UX-15)

- [x] No Markdown symbols (#28): the Ask prompt asks for plain text, and `answerParts` in `assistant/chat.ts` drops any `**` and `#` marks that still arrive.
- [x] Short and plain (#28): answer first, at most 5 short items, about 600 characters except total cost or time, terms explained once. Checked live against OpenAI through the local API with 5 guest questions (Filipino and English): no `**` in any raw answer, 291-330 characters, cost answer 1,960.
- [x] Tappable contacts (#29): emails, https links and Philippine phone numbers become links. Unit tests cover what is and is not linked.
- [ ] Review, then repeat the guest questions on production after deploy.

# AB#167: onboarding that fits a phone (S7-UX-13)

- [x] Sign-in copy (#18): the panel and the guest note both say guest answers stay in this browser only.
- [x] Skip in reach (#19) and rephrase right away (#20, D39) on Describe. Unit test for `extractionNextAction`.
- [x] Sari-sari store is Retail (#21): extraction prompt rule, cases 26-27, Retail description migration `RetailCategoryExamples`. Live OpenAI check: 7 of 7 cases correct.
- [x] Next in reach (#22): sticky on phones on Type, Category and Status. Checked in a browser at 360 and 1280 px.
- [ ] Review, and CI migration after merge.

# AB#165: Ask, official forms and registration costs (S7-UX-11)

- [x] Step detail and All documents use the same PDF link as Ask for the Pasig form and BIR 1901 or 1903. [Guest screenshots](docs/qa/AB-165) cover 360 and 1280 px.
- [x] Added BIR online seller guidance and updated cost and time information in a data-only migration. [Source checks and limits](docs/research/fees-and-online-sellers.md) cover each step.
- [x] Tested both document endpoints and the fake OpenAI request for retail, café partnership and corporation profiles.
- [ ] Review and CI migration after merge. Check actual guest answers for the three reported questions after deployment. Barangay and fire figures need separate confirmation.

# Current implementation: Krystelle's Sprint 7 backend tickets

Scope and acceptance criteria remain in `docs/AsikaGo_Sprint7_Final_Ticket_Breakdown_v1.0.md`
and `docs/AsikaGo_Sprint6-7_Ticket_Breakdown_v1.0.md`. Krystelle authorized
implementation on December 7, 2026. Build order: AB#139, then AB#145.

## AB#139: private document photos

- [x] Inspect callers, existing auth, roadmap rules, storage decision and API contracts.
- [x] Entity and migration, including private bucket provisioning and metadata RLS.
- [x] Upload validation, ownership, five-photo limit, signed URLs and deletion.
- [x] Fake-storage tests, generated OpenAPI/types and frontend compatibility checks.
- [x] Review access control, failure handling, generated contracts and migration SQL.

The full implementation is verified by 224 backend tests (zero compiler warnings),
frontend build and 108 frontend tests. Lint passes with existing warnings.
Live Supabase upload/sign/delete and PostgreSQL concurrent uploads are not
exercised. Migration SQL is generated and inspected, not applied.

## AB#145: voice session endpoint

- [x] Confirm prerequisites; identify the tested GPT-Live/client-secret flow mismatch.
- [x] Grounded session, own-document tool, Google-provider restriction and daily cap.
- [x] Default-off flag and `/api/me` capability.
- [x] Fake-handler tests, generated contracts and review.

Validation covers shared text/voice context, document tool allowlist, disabled
and guest/non-Google access, invalid/oversized SDP, invalid steps, provider
failure/timeout, no session retries, and the atomic per-user daily limit/reset.
Live SDP/media/delegated-tool behavior and client timeout remain AB#146/AB#147
integration checks. The default-off flag is unchanged.

Krystelle approved retaining the pre-checked GPT-Live flow (backend SDP exchange).
D31 records the change to D25. Seth's connection contract is documented in
`docs/design/US-016-backend-contract.md`. Both backend tickets are Active on Azure;
neither is closed or merged.

Krystelle authorized committing, pushing and opening a PR on December 7, 2026.
Live migrations, deployments and ticket closure remain outside this handoff.
AB#140 remains Jude's independent photo integration check. Parent stories AB#38
and AB#39 remain open until their remaining child work and QA are complete.

The working system diagram is `graphify-out/krystelle-backend.mmd`, ignored by Git.

# AB#156: one set of animations (S7-UX-05)

- [x] Shared timings in `frontend/src/lib/motion.ts`; shared bar and fold in `frontend/src/components/Motion.tsx`.
- [x] Reduced motion handled once, in `App.tsx` (`skipAnimations`). CSS animations use `motion-safe` / `motion-reduce`.
- [x] Route fade, checkmark, ready bars, step-done celebration, folds and chat sheet checked live at 360 px and desktop, with reduced motion off and on.
- [ ] Review by Keisuke.

# Piko mascot (no AB ticket)

- [x] `scene.rml` converted to `frontend/src/components/piko/piko-data.ts`; `Piko` plays it with the Rive easings and state machine (D33).
- [x] Onboarding: Piko asks each question from a speech bubble; thinks while Describe reads the answer.
- [x] Ask chat: Piko's head on the brand tint; only the newest answer moves.
- [x] Step done: Piko does the big cheer over a soft backdrop (3.2 s), with a random cheer line (Great!, Nice!, Awesome!, Amazing!, Good job!, Well done!, Nailed it!, One step closer!; never the same twice in a row) and a confetti burst around him. The last step says "You made it to Biz!" and fills the screen with a burst and a rain. Nothing plays with reduced motion.
- [x] Checked live at 360 px and desktop, with reduced motion off and on.
- [ ] PR review.

# AB#164: requirements that match the business (S7-UX-10)

- [x] Fire inspection (#10): step 4 lists the BFP Citizen's Charter documents for an FSIC for Certificate of Occupancy, sourced and dated 2026-12-13. Migration `AlignFireAndBarangayRequirements`.
- [x] Home store barangay papers (#6): Barangay San Antonio's building, insurance and fee items become "If your business is in Barangay San Antonio" examples. No new onboarding question.
- [x] Research recorded in `docs/research/requirements-pasig.md` with status per fact.
- [x] Migration SQL tested, and the whole migration chain applied up and down on a throwaway local PostgreSQL 18 (not the dev database).
- [x] Doesn't apply (#2, stretch, D35): `may_not_apply` on 24 conditional rows, a reason per roadmap, `PUT /api/roadmap/requirements/{id}/not-applicable`. Counts recalculate on the roadmap, the step and All documents. Checked in a browser at 360 px and 1280 px against the throwaway database. Migration `AddRequirementNotApplicable`.
- [ ] Ask assistant reads "Doesn't apply" reasons (later; `RoadmapPromptContext.cs` belongs to another ticket).
- [ ] PR review.

# AB#168: roadmap and step page say what's next (S7-UX-14)

- [x] Next task first (#23): the route illustration sits below the Next button and the documents link.
- [x] Undo where you tapped (#26): the bottom card stays when a step is done and offers "Mark as not done".
- [x] Online steps (#27): "Mark it as done when you have your certificate or confirmation." Unit test for `isOnlineOnly`.
- [x] Checked in a browser at 360 and 1280 px.
- [ ] Review.

## AB#168 follow-up: action-led roadmap next-step button

- [x] Show a small visible `Step {number}` label above the primary `/roadmap/steps/{number}` action button (`Register your business name` for DTI) using stable `stepId` action labels across all 12 Pasig steps (including SEC, conditional steps, and both BIR variants).
- [x] Handle string step numbers, unknown steps, 360 px wrapping for long labels, and accessible label association (`aria-describedby`), verified with dedicated frontend tests and production build.
- [x] Checked the combined roadmap at 360 and 1280 px in Chromium with sample data. Parent story remains open.
