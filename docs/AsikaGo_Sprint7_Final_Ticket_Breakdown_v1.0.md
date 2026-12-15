# AsikaGo Sprint 7 Final Ticket Breakdown v1.0

## Document Information

**Project:** AsikaGo
**Window:** Sprint 7, extended: Monday December 7 to Monday December 14, 2026.
UI/UX polish December 15-17, code freeze December 18-20 (D43). Final demo **Monday, December 21**.
**Goal:** The last sprint. Every open ticket, the UI polish, and the missing
tickets for a finished, demo-ready app.
**Prepared:** December 4, 2026
**Owner:** Product Owner
**Status:** Approved by PO on Dec 4, 2026. Tickets created in Azure Boards (AB#150 to AB#160).
**Replaces:** Sections 6-8 of the Sprint 6-7 Ticket Breakdown for dates and
owners. Acceptance criteria of existing tickets stay as written there unless
this document changes them. There is no Sprint 8.

**Related documents:** Sprint 6-7 Ticket Breakdown v1.0 (acceptance criteria for
AB#139 to AB#149), `docs/decisions.md`, `docs/qa/ai-qa-cases.md`,
`docs/qa/voice-prechecks.md`

---

## 1. Why this plan exists

The Sprint 6-7 plan had every story built by December 4. Part A (Sprint 5
carry-over, US-015, the voice pre-checks) is done and merged. Part B is not
started: no US-010, US-016 or US-017 code exists, and no PRs are open. The demo
moved to December 21, so the sprint runs to December 14 and the week after is a
freeze.

The PO also finds the app cluttered: too much text, too little spacing, flat
interactions. The worst case is All documents, which shows 57 documents as one
flat list. Section 5 turns that into six polish tickets.

Ticket IDs, fields, Definition of Ready, Definition of Done, and the writing
rules for user-facing text are the same as Sprint 3 Ticket Breakdown, Section 1.
Work not tied to one story uses `S7` as its ID prefix.

### Scope

| Part | What | Done by |
|---|---|---|
| A. Records | Voice pre-check result, decisions catch-up, this plan on the board | **Dec 7** |
| B. Features | US-010 photos, US-017 voice description, US-016 mic, read aloud, talk mode | **Dec 10** (talk mode: Dec 12) |
| C. Polish | Documents, What to bring, Where to go, guest banner, animations, icons | **Dec 10** |
| D. Finish | AB#119 follow-up, end-to-end pass, fixes, final docs, demo prep | **Dec 14** |
| Polish | UI/UX changes, merged with green CI and one review (D43) | Dec 15-17 |
| Freeze | Demo rehearsal on the live URL. Only fixes for anything that breaks the demo | Dec 18-20 |

**Nothing is cut.** Talk mode may run into the fix days. **Hard stop: Saturday,
December 12.** If US-016-FE-02 (AB#146) is not merged by then,
`OpenAI:VoiceEnabled` stays false for the demo, and the demo shows the mic and
read aloud. No code is removed.

### Takeover rule

Same as Sprint 6-7: if a ticket's owner has no PR open by its due date, Jude
takes it.

---

## 2. Current state (what already exists on `main`)

| Already exists | Where |
|---|---|
| Everything in Sprint 6-7 Ticket Breakdown, Section 2 | |
| Offices on step detail, embedded map (AB#130, AB#131, AB#135) | `frontend/src/features/roadmap/WhereToGo.tsx` |
| Ask endpoint on OpenAI, with tests (AB#117, AB#118) | `Features/Assistant/` |
| Chat sheet (AB#129) | `frontend/src/features/assistant/` |
| Description step, "Not sure" helper (AB#126, AB#127) | `frontend/src/features/assessment/` |
| AI on the deployed app (AB#120) | Render |
| Q&A test set, run 2: 17/20, zero invented facts (AB#119) | `docs/qa/ai-qa-cases.md` |
| D24-D26 (AB#136) | `docs/decisions.md` |
| Photo and voice designs (AB#137, AB#138) | `docs/design/` |
| Voice pre-check page | `tools/voice-precheck/` |
| `motion` and `lucide-react` installed | `frontend/package.json` |
| Service role key on Render as `Supabase__ServiceRoleKey` | Render |

**Not there yet:** `document_photos`, the transcribe and voice-session
endpoints, any voice code in the app, results in `docs/qa/voice-prechecks.md`
(the file on `main` is the blank template), any end-to-end results file.

**Board problems found while planning:**

- AB#132 and AB#133 are closed, but `voice-prechecks.md` has no results. Jude ran the AB#132 talk session himself and the verdict is **go**. S7-PM-04 records it.
- AB#109 (end-to-end pass and user test) was closed on Nov 23 with no results file. It stays closed. S7-QA-01 replaces it.
- PR #88 shipped 5 approved differences from AB#126 that are not in `decisions.md`.
- D26 does not name the config key (`Supabase:ServiceRoleKey`).
- US-013A (AB#38) is still New in Sprint 6.

---

## 3. Part A: Records (due Dec 7)

### S7-PM-03: Put this plan on the board

| Field | Value |
|---|---|
| AB# | AB#150 |
| Parent | US-011B (AB#54) |
| Type | Product |
| Assignee | Jude |
| Priority | **Must. First ticket.** |
| Estimate | 1 h |
| Due | **Dec 7** |

**Acceptance criteria.**

- [ ] Every new ticket in this document created under its parent in `AsikaGo\Sprint 7`, with the AB# filled in here.
- [ ] AB#139 reassigned to Krystelle and AB#140 to Jude. Due dates on AB#139 to AB#149 match Section 9.
- [ ] Sprint 7's end date moved to Dec 14 on Azure Boards and in Notion.
- [ ] The team is told in the group chat: the dates, the talk mode hard stop, the build order in Section 10, and that Seth rebases his branch on the latest `main`.

### S7-PM-04: Voice pre-check result and decisions catch-up

| Field | Value |
|---|---|
| AB# | AB#151 |
| Parent | US-016 (AB#110) |
| Type | Product / Decision |
| Assignee | Jude |
| Priority | **Must. Before US-016-BE-01.** |
| Estimate | 1.5 h |
| Due | **Dec 7** |

**Acceptance criteria.**

- [ ] `docs/qa/voice-prechecks.md` section 1 summary filled in from Jude's AB#132 session: model, talk time, cost, the three yes/no lines, invented answers, and **Go** with the reason. Rows Jude didn't run are marked "not run".
- [ ] D26 amended: the key is read from config `Supabase:ServiceRoleKey` (Render env var `Supabase__ServiceRoleKey`, user-secrets locally).
- [ ] D27 added: the 5 approved differences from PR #88 (loading copy, manual choices kept, quiet line only on unanswered fields, privacy line, extra handling), one line each.

AB#133's summary stays open. Its model and price are confirmed in US-017-BE-01
(Sprint 6-7 Breakdown, Section 12).

---

## 4. Part B: Features (due Dec 10, talk mode Dec 12)

**Local implementation, December 7 (Krystelle):** AB#139 and AB#145 are on
`feature/139-145-photo-and-voice-backend`, pending review, merge and live checks.
AB#145 follows Krystelle's approved GPT-Live SDP exchange (D31), replacing the
original client-secret response. The frontend contract and tool handoff are in
`docs/design/US-016-backend-contract.md`; current validation is in `ROADMAP.md`.
AB#140 remains Jude's independent check. No photo or talk-mode frontend is
included in these backend changes.

Acceptance criteria are unchanged from Sprint 6-7 Ticket Breakdown, Section 6,
except where noted. Only owners and dates change.

| ID | AB# | Title | Owner | Est. | New due |
|---|---|---|---|---|---|
| US-017-BE-01 | AB#142 | `POST /api/assistant/transcribe` | Krystelle | 3 h | **Dec 7** |
| US-010-BE-01 | AB#139 | Photo storage and endpoints | **Krystelle** (was Jude) | 5 h | **Dec 8** |
| US-016-BE-01 | AB#145 | Voice session endpoint | Krystelle | 5 h | **Dec 9** |
| US-010-BE-02 | AB#140 | Photo integration tests | **Jude** (was Krystelle) | 2 h | Dec 9 |
| US-017-FE-01 | AB#143 | Mic on the description step | Seth | 3 h | Dec 9 |
| US-010-FE-01 | AB#141 | Photos on document rows | Keisuke | 4 h | **Dec 10** |
| US-016-FE-01 | AB#144 | Mic and read aloud in the chat | Seth | 3 h | Dec 10 |
| US-016-FE-02 | AB#146 | Talk mode | Seth (Jude pairs) | 5 h | Dec 10, **hard stop Dec 12** |
| US-016-AI-02 | AB#147 | Voice test run | Michelle | 2 h | Dec 11, talk mode part by Dec 13 |

**Changes from Sprint 6-7.**

- **AB#139 moves to Krystelle, AB#140 to Jude.** Jude's load was about 23 h against 8-18 h for everyone else. AB#140 is the second person checking the photo code, so it moves to Jude instead of staying with the builder.
- **AB#139 reads the service role key from `Supabase:ServiceRoleKey`** (D26 as amended in S7-PM-04).
- **AB#141 builds on the shared `DocumentRow` from S7-UX-01**, not the current rows. It starts after S7-UX-01 and AB#139 merge.
- **Krystelle's order is AB#142, AB#139, AB#145.** Each one unblocks the next frontend ticket: Seth's mic, Keisuke's photos, Seth's talk mode.
- **Talk mode is a go** (Jude's AB#132 session). AB#145 and AB#146 stay in.
- **AB#147:** the US-017 and mic parts run on Dec 11. The talk mode part runs within a day of AB#146 merging, and is marked "not shipped" if the hard stop hits.

---

## 5. Part C: Polish (due Dec 10)

Six tickets from the PO's walkthrough. All are frontend only. No API, schema or
seed change.

**Shared rules for every S7-UX ticket.**

- No new npm package. Use `motion`, `lucide-react` and Tailwind, which are already installed.
- 360 px and desktop. Touch targets at least 44 px. Nothing is hidden from screen readers that a sighted user can see.
- **No separate design mockup.** These change screens that already exist. Each PR has before and after screenshots at 360 px and desktop instead. Jude's PRs are approved by Keisuke, and Keisuke's by Jude.
- No user-facing text changes meaning. Shorter labels are fine. Facts from the seed (fees, forms, offices) stay as written.

### S7-UX-01: Shared document row and "What to bring"

| Field | Value |
|---|---|
| AB# | AB#152 |
| Parent | US-011B (AB#54) |
| Type | Frontend |
| Assignee | Jude |
| Priority | **Must. Blocks AB#141.** |
| Estimate | 3 h |
| Due | **Dec 8** |
| Blocks | US-010-FE-01 (AB#141), S7-UX-02 |

Today every document on step detail has a full "Source: ... (checked ...)" link
under it, so one document takes 3-4 lines and Step 1 repeats the same source 5
times.

**Acceptance criteria.**

- [ ] One `DocumentRow` component used by both step detail ("What to bring") and All documents.
- [ ] The row shows the checkbox and the document name. The longer description shows under the name in smaller text.
- [ ] The source is behind a small info icon on the row, with its name and checked date, and the link opens in a new tab. If every document in a step has the same source, it shows once under the "What to bring" heading instead.
- [ ] Documents that start with "If your business is a ..." are grouped under one closed "Only for some businesses (N)" fold at the end of the step's list. Opening it shows them as normal rows. Checking them works as before (D17, D19).
- [ ] The row leaves room for the photo button and thumbnails AB#141 adds.

### S7-UX-02: All documents without the wall of text

| Field | Value |
|---|---|
| AB# | AB#153 |
| Parent | US-011B (AB#54) |
| Type | Frontend |
| Assignee | Jude |
| Estimate | 2 h |
| Due | Dec 9 |
| Depends on | S7-UX-01 |

**Acceptance criteria.**

- [ ] Uses `DocumentRow` and the "Only for some businesses" fold from S7-UX-01.
- [ ] A step marked done is collapsed to one line ("Step 1, DTI Business Name Registration, done, 5 of 5 ready") and opens on tap.
- [ ] The first step that is not done is open. Later steps are collapsed until tapped.
- [ ] The "N of M ready" count at the top leaves out "Only for some businesses" documents unless the user checked them, and says so under the bar ("+19 only for some businesses"). Otherwise the count follows D19. Step progress (D18) is unchanged, since it counts steps, not documents. Recorded as D28 in this PR.
- [ ] At 360 px, a new user's first screen shows the summary and the first open step's documents, not the guest banner and one step.

### S7-UX-03: Compact office cards in "Where to go"

| Field | Value |
|---|---|
| AB# | AB#154 |
| Parent | US-015 (AB#41) |
| Type | Frontend |
| Assignee | Keisuke |
| Estimate | 3 h |
| Due | Dec 8 |

Step 5 shows 4 BPLD cards with every phone, email and button open, about 4
screens of scrolling on a phone.

**Acceptance criteria.**

- [ ] Each card shows the office name, the access label (In person / Online), the address, the hours, "Show map" (AB#135) and "Open in Google Maps".
- [ ] Phones and email are under one "Contact" fold on the card.
- [ ] A step with more than 2 offices shows the first 2 and a "+N more offices" button that shows the rest.
- [ ] "Confirm before you go" for unverified offices (D23) stays visible, not folded.

### S7-UX-04: Slimmer guest banner

| Field | Value |
|---|---|
| AB# | AB#155 |
| Parent | US-011B (AB#54) |
| Type | Frontend |
| Assignee | Keisuke |
| Estimate | 1.5 h |
| Due | Dec 9 |

**Acceptance criteria.**

- [ ] The "Save with Google" banner is one line at 360 px: short text and the Google button, no box taller than the button.
- [ ] It shows on the same screens as today (D20). The roadmap preview text (D11) stays.
- [ ] It doesn't cover content or the chat button.

### S7-UX-05: One set of animations

| Field | Value |
|---|---|
| AB# | AB#156 |
| Parent | US-011B (AB#54) |
| Type | Frontend |
| Assignee | Jude |
| Estimate | 3 h |
| Due | Dec 10 |
| Depends on | S7-UX-01 to S7-UX-04 merged, so it animates the final screens |

**Acceptance criteria.**

- [ ] Page content fades in on route change (about 150-200 ms).
- [ ] Checking a document animates the checkmark. The step's and the page's "ready" bars animate to their new width.
- [ ] Marking a step done shows a short celebration on step detail (under 1 s) and the roadmap progress bar fills.
- [ ] Folds (S7-UX-01 to 03) open and close with a height animation. The chat sheet slides up.
- [ ] All of it is off when the device has reduce motion set (`prefers-reduced-motion`).
- [ ] No animation delays a tap: the checkbox state changes at once, the animation follows.

### S7-UX-06: Icons for steps and status

| Field | Value |
|---|---|
| AB# | AB#157 |
| Parent | US-011B (AB#54) |
| Type | Frontend |
| Assignee | Jude |
| Estimate | 2 h |
| Due | Dec 10 |

**Acceptance criteria.**

- [ ] Each step has one `lucide-react` icon by agency (DTI / SEC, barangay, zoning, fire, City Hall, BIR, and so on), shown on the roadmap step list and the step detail header. The icon comes from a small map in the frontend keyed by step id. No schema change.
- [ ] Status icons, used the same way everywhere: done, may not apply, next step.
- [ ] No icon on each document row. 57 icons would be clutter of their own.
- [ ] Icons next to text are hidden from screen readers. Icons alone have a label.

---

## 6. Part D: Finish (due Dec 14)

### US-013-AI-03: Close the AB#119 answer gaps

| Field | Value |
|---|---|
| AB# | AB#158 |
| Parent | US-013A (AB#38) |
| Type | AI / QA |
| Assignee | Michelle |
| Estimate | 2 h |
| Due | Dec 9 |

Run 2 failed Q06 (no Form 1901 or ORUS), Q16 (no ₱30 documentary stamp tax)
and Q17 (doesn't say the roadmap is for a Sole Proprietorship). All three facts
are in the seed rows the prompt already gets, so the short-answer rule is
cutting them. This is not missing data.

**Acceptance criteria.**

- [ ] Michelle confirms the run 2 prompt change in the PR description.
- [ ] One prompt change aimed at the three gaps, then all 20 questions rerun. Results as run 3 in `docs/qa/ai-qa-cases.md`.
- [ ] The change is kept only if run 3 scores 17/20 or more with zero invented facts. Otherwise the prompt goes back to run 2 and the result is still recorded.

### S7-QA-01: End-to-end pass (replaces AB#109)

| Field | Value |
|---|---|
| AB# | AB#159 |
| Parent | US-011B (AB#54) |
| Type | QA |
| Assignee | Keisuke |
| Priority | **Must** |
| Estimate | 3 h |
| Due | **Dec 11** |
| Depends on | Part B (except talk mode) and Part C merged |

The end-to-end part of Sprint 5 Ticket Breakdown, Section 9, following
`.claude/skills/e2e-testing/SKILL.md`, on the live URL, as a guest and as a
Google user. **No user test sessions this sprint.** Keisuke runs each item
himself: the 8 from AB#109, plus:

- "Find the business permit office on a map."
- "Take a photo of your barangay clearance and save it."
- "Describe your business by speaking."
- "Ask the app a question by voice and listen to the answer."
- "Find every document you still need. Is it easy to see what's left?"
- "Ask the app what you still need, in a voice conversation." (if talk mode merged; otherwise in AB#147)

**Acceptance criteria.**

- [ ] Results in `docs/qa/final-test-results.md` (pass / fail per item, at 360 px and desktop).
- [ ] Every failure is a Bug on Azure Boards linked to its story, with an owner and a Dec 14 due date set at the Dec 11 standup.
- [ ] Test users are removed from `asikago-dev`.

### S7-FIX: Bug fixes (Dec 12-14)

Every Bug from S7-QA-01 is fixed by its owner by Dec 14. About 3 h per person
is held free. A Bug that can't be fixed by Dec 14 is written in the demo script
as a known issue, and the demo path avoids it.

### S7-OPS-01 (AB#148): Production config, re-dated

Jude. Due **Dec 11 morning**, before S7-QA-01. Acceptance criteria as Sprint
6-7. The talk mode check on the live URL runs the day AB#146 merges.

### S7-PM-05: Demo script and demo account

| Field | Value |
|---|---|
| AB# | AB#160 |
| Parent | US-011B (AB#54) |
| Type | Product |
| Assignee | Michelle |
| Estimate | 2 h |
| Due | Dec 14 |

**Acceptance criteria.**

- [ ] `docs/demo-script.md`: the demo path in order, who presents each part, about how long each part takes, and what to do if a step fails (Render asleep, OpenAI slow, talk mode off).
- [ ] One demo Google account on the live app with a Food and Beverage roadmap, Step 1 done, some documents checked, and one photo saved, so the demo doesn't start from zero.
- [ ] A rehearsal date between Dec 15 and Dec 20 agreed in the group chat. Run `keep-warm.yml` by hand before the rehearsal and before the demo.

### S7-PM-02 (AB#149): Final docs and board sync, re-dated

Jude. Due **Dec 14**. Acceptance criteria as Sprint 6-7, plus:

- [ ] README "Features": US-012, US-013, US-010, US-016 and US-017 moved to "Available now". The "In progress" section removed.
- [ ] US-012, US-013 and US-013A (AB#38) closed when their tasks are closed.

---

## 7. Freeze: December 18-20

December 15-17 is open for UI/UX polish merges (D43). The rules below start December 18.

- No feature work and no polish merges.
- A merge is allowed only to fix something on the demo path, with one review.
- The rehearsal from S7-PM-05 runs on the live URL with the demo account.

---

## 8. Out of scope

- Saved chat history, or chat that survives a refresh (D22).
- Text recognition (OCR) on document photos.
- More cities, more categories, a line-of-business field.
- PDF generation and renewal reminders (PRD "Won't Have" list).
- Redesigning screens the PO didn't flag (landing, sign-in, assessment, My Business, chat sheet). S7-UX-05 animates them but doesn't change their layout.

---

## 9. Ticket summary

| ID | Title | Owner | Est. | Due | Part |
|---|---|---|---|---|---|
| S7-PM-03 (AB#150) | Plan on the board | Jude | 1 h | Dec 7 | A |
| S7-PM-04 (AB#151) | Voice result + D26/D27 | Jude | 1.5 h | Dec 7 | A |
| US-017-BE-01 (AB#142) | Transcribe endpoint | Krystelle | 3 h | Dec 7 | B |
| US-010-BE-01 (AB#139) | Photo storage + endpoints | Krystelle | 5 h | Dec 8 | B |
| S7-UX-01 (AB#152) | Shared document row | Jude | 3 h | Dec 8 | C |
| S7-UX-03 (AB#154) | Compact office cards | Keisuke | 3 h | Dec 8 | C |
| US-016-BE-01 (AB#145) | Voice session endpoint | Krystelle | 5 h | Dec 9 | B |
| US-010-BE-02 (AB#140) | Photo tests | Jude | 2 h | Dec 9 | B |
| US-017-FE-01 (AB#143) | Mic on describe step | Seth | 3 h | Dec 9 | B |
| S7-UX-02 (AB#153) | All documents | Jude | 2 h | Dec 9 | C |
| S7-UX-04 (AB#155) | Slimmer guest banner | Keisuke | 1.5 h | Dec 9 | C |
| US-013-AI-03 (AB#158) | AB#119 gaps | Michelle | 2 h | Dec 9 | D |
| US-010-FE-01 (AB#141) | Photos on document rows | Keisuke | 4 h | Dec 10 | B |
| US-016-FE-01 (AB#144) | Mic + read aloud in chat | Seth | 3 h | Dec 10 | B |
| US-016-FE-02 (AB#146) | Talk mode | Seth (Jude pairs) | 5 h | Dec 10, stop Dec 12 | B |
| S7-UX-05 (AB#156) | Animations | Jude | 3 h | Dec 10 | C |
| S7-UX-06 (AB#157) | Icons | Jude | 2 h | Dec 10 | C |
| S7-OPS-01 (AB#148) | Production config | Jude | 1 h | Dec 11 | D |
| S7-QA-01 (AB#159) | End-to-end pass | Keisuke | 3 h | Dec 11 | D |
| US-016-AI-02 (AB#147) | Voice test run | Michelle | 2 h | Dec 11 / 13 | B |
| S7-FIX | Bug fixes | everyone | ~3 h each | Dec 14 | D |
| S7-PM-05 (AB#160) | Demo script + account | Michelle | 2 h | Dec 14 | D |
| S7-PM-02 (AB#149) | Final docs + board | Jude | 2 h | Dec 14 | D |

---

## 10. Dependency flow and build order

```
Dec 7   S7-PM-03, S7-PM-04 (D26 key name) ─► AB#139
        AB#142 transcribe ─┬─► AB#143 mic on describe (Dec 9)
                           └─► AB#144 mic + read aloud (Dec 10)
Dec 8   S7-UX-01 DocumentRow ─┬─► S7-UX-02 All documents (Dec 9)
        AB#139 photos BE ─────┼─► AB#141 photos on rows (Dec 10)
                              └─► AB#140 photo tests (Dec 9)
        S7-UX-03 office cards (Keisuke, while he waits for the row)
Dec 9   AB#145 voice session ─► AB#146 talk mode (Dec 10, stop Dec 12) ─► AB#147 talk part
        S7-UX-04 banner, US-013-AI-03
Dec 10  S7-UX-01..04 merged ─► S7-UX-05 animations, S7-UX-06 icons
Dec 11  AB#148 live config (morning) ─► S7-QA-01 end-to-end pass
Dec 12-14  S7-FIX ─► S7-PM-05 demo script, AB#149 final docs
Dec 15-17  UI/UX polish (D43)
Dec 18-20  Freeze, rehearsal
Dec 21  Demo
```

**Build order: document rows first.** Jude's S7-UX-01 and Keisuke's AB#141
edit the same row. The row is restyled once, by Jude, by Dec 8. Keisuke adds
photos to that row, so nobody rebuilds someone else's work. Keisuke spends Dec
7-8 on S7-UX-03 and S7-UX-04, which are in other files. Animations and icons go
last, because they touch every screen.

**File ownership.**

- Jude: `DocumentRow`, `DocumentsPage.tsx`, the "What to bring" part of `StepDetailPage.tsx`, the animation and icon changes.
- Keisuke: `WhereToGo.tsx`, the guest banner, the photo UI inside `DocumentRow` after S7-UX-01 merges.
- Seth: `features/assistant/`, the describe step.
- Krystelle: `Features/Assistant/` transcribe and voice-session handlers, the photo backend.
- Michelle: `docs/` only.

---

## 11. Workload

| Person | Tickets | Total |
|---|---|---|
| Jude | S7-PM-03, S7-PM-04, AB#140, S7-UX-01, 02, 05, 06, pairs on AB#146, AB#148, AB#149, fixes | ≈ 22.5 h + takeovers |
| Krystelle | AB#142, AB#139, AB#145, fixes | ≈ 16 h |
| Seth | AB#143, AB#144, AB#146, fixes | ≈ 14 h |
| Keisuke | S7-UX-03, S7-UX-04, AB#141, S7-QA-01, fixes | ≈ 14.5 h |
| Michelle | US-013-AI-03, AB#147, S7-PM-05, fixes | ≈ 9 h |

About 76 h over 6 working days (Dec 7-12) plus 2 fix days. That is more per
week than any earlier sprint finished. Jude still carries the most: moving
AB#139 saved 3 h, but the new records and polish tickets added them back.
Krystelle's 13 h of endpoints in Dec 7-9 is the tightest stretch.

---

## 12. Risks

| Risk | Impact | What we do |
|---|---|---|
| Other subjects' deadlines again | Features slip into the fix days | Takeover rule. Feature and polish due dates are Dec 10, leaving Dec 12-14 as buffer |
| Krystelle's three endpoints slip | Seth and Keisuke wait | Her order unblocks one frontend ticket per day. Seth builds against the fake mode first. Takeover rule |
| Talk mode not merged by Dec 12 | No talk mode at the demo | Voice flag stays off. Mic and read aloud are still shown |
| Polish breaks a working screen the day before the end-to-end pass | Bad test results | Polish is due Dec 10, the test is Dec 11, fixes are Dec 12-14. Before and after screenshots in every PR |
| A fix during the freeze breaks the demo | Demo fails | Freeze rule. Rehearsal on the live URL with the demo account |
| Voice spend | Credits run out | Google users only, 3 sessions a day, 3-minute cap, flag on only for testing and the demo |
| Render asleep at the demo | Demo hangs | Run `keep-warm.yml` by hand, open the app 2 minutes before |

**Checked at the start of the ticket that needs it** (unchanged from Sprint
6-7): the talk mode client-secret endpoint and session options (AB#145), the
transcription model and price (AB#142), the Storage client or plain HTTP
(AB#139).
