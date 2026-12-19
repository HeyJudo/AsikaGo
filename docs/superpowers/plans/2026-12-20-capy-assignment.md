# Assignment for Engr Lead (Capy): AsikaGo Release 1, document reuse and samples

Paste everything below the line into Capy.

---

You are building two slices of AsikaGo Release 1 in the repo `HeyJudo/AsikaGo`. Claude Code builds the other slices at the same time on Jude's machine, so stay strictly inside the files listed under "You own". Jude is asleep. Do not ask questions that block you. Choose the option the docs support, write it in the PR under "Decisions", and keep going.

## Read first

- `CLAUDE.md`. Its rules apply to you. In particular: no new packages, never run `dotnet ef database update`, no migrations, no secrets, and nothing ever goes on `main`.
- `docs/decisions.md`, which wins over every other doc. D48 explains the progress entity methods you must use.
- `docs/superpowers/plans/2026-12-20-release1-parallel-plan.md` on branch `release1`. It holds the file ownership table and both shared contracts. If it disagrees with this message, the plan file wins.
- Design images in `docs/design/release1/` show the approved look of the other screens. Match their tokens: brand `#2340d5`, gold `#f1b132`, navy `#14215b`, cream `#faf7f0`, and the Poppins font.

## Context

AsikaGo gives Pasig City micro-entrepreneurs a business-registration roadmap. The roadmap has up to 10 steps, and each step lists documents to bring ("requirements"). Some steps ask for the same physical document. For example, the same valid government ID is listed in steps 1A, 5 and 10A. Today the user has to mark it ready in every step. Release 1 fixes that, and it adds "See sample" for documents people get wrong.

## Slice C1: smart document reuse (start now, from `release1`)

Branch: `feature/release1-document-reuse` from `release1`. PR into `release1`.

1. Add `backend/src/AsikaGo.Api/Features/Roadmap/SharedDocuments.cs`. It is a static map from requirement ID (GUIDs from `database/seed/001_pasig_knowledge_base.sql`) to a shared document key. Follow the `BusinessLogos.Presets` pattern in `Features/Assessment/AssessmentRecords.cs`.
   - Map only requirements that are the same physical document. Candidates are the valid government ID, the DTI Business Name Certificate, the Barangay Business Clearance and proof of address. Check each one's seed description first.
   - "Valid IDs and TIN of every owner" and "Authorization letter and ID" stay separate.
   - List the final mapping in the PR, with one line of reasoning per group.
2. Add `string? SharedDocumentKey` and `IReadOnlyList<int> AlsoNeededInSteps` (default `[]`) to `RequirementResponse` in `RoadmapRecords.cs`, as init properties. `AlsoNeededInSteps` lists the other step numbers in this user's roadmap that need the same document, without the current step, in ascending order. Fill both in the step detail and documents responses.
3. Change `PUT /roadmap/requirements/{requirementId}` (`UpdateRequirement` in `RoadmapEndpoints.cs`) so that `isPrepared` sets every requirement in this user's roadmap with the same key, in one `SaveChanges`, through the D48 entity methods. It still returns 204. Do not change the not-applicable endpoint.
4. Add backend tests:
   - Marking a shared document ready marks it ready in every step that has it.
   - Marking it not ready clears it everywhere.
   - A requirement without a key changes only itself.
   - `AlsoNeededInSteps` is correct, and is empty for a step that is not in the user's roadmap.
   - The not-applicable endpoint does not sync.
5. Run `cd backend && dotnet build && dotnet test`, then `cd frontend && npm run gen:api`. Commit both `backend/openapi/AsikaGo.Api.json` and `frontend/src/lib/api-types.ts`.
6. In `frontend/src/lib/queries.ts`, change `useUpdateRequirement` so that on settle it invalidates every `['roadmap-step']` query, not only the current step number. Change nothing else in that file.

## Slice C2: reuse pill and document samples (start after C1)

Branch: `feature/release1-document-samples`. Branch from `release1` if C1 is merged into it. Otherwise branch from your C1 branch and say so in the PR. PR into `release1`.

Language contract, from `frontend/src/lib/language.tsx`:

```ts
const s = useStrings(documentStrings) // documentStrings: Record<'en' | 'fil', typeof en>
```

- Put your strings in `frontend/src/features/progress/strings.ts` and `frontend/src/features/roadmap/stepStrings.ts`, with every key in both `en` and `fil`.
- Write Filipino by following `docs/translation-guide.md`: casual-polite ka/mo, no "po", English loanwords kept, never `Intl.PluralRules('fil')`.
- Translate every user-facing string in the files you own, not only the new ones.

Build:

1. **Reuse pill.** Where a requirement has `alsoNeededInSteps.length > 0`, show a small pill under the document name in `DocumentRow.tsx` and in the "What to bring" list of `StepDetailPage.tsx`.
   - Content: a lucide `Link2` icon at 12px, then "Also needed in step 5" or "Also needed in steps 3 and 5". The Filipino is "Kailangan din sa step 5".
   - Style: 12px text, `text-muted-foreground`, background `#f1ece0` (cream-deep), fully rounded, padding 2px by 8px.
   - When the user marks a shared document ready, the other steps update through the query invalidation from C1. Add no toast.
2. **See sample (3 documents).** Use the research in `docs/research/document-samples.md`: Valid government ID (PhilID front and back, high confidence), DTI Business Name Certificate (medium), and Community Tax Certificate / Cedula, BIR Form 0016 (medium).
   - A "See sample" text button (brand colour, 13px, lucide `Eye`) sits under the name of the matching requirements.
   - It opens the existing `components/ui/dialog.tsx` with:
     - the document name as the title
     - an inline SVG illustration in `frontend/src/features/progress/samples/`, one component per document
     - 3 or 4 gold numbered markers on the illustration that match a numbered "What to check" list below it
     - one source line: "Based on <official source>, checked Dec 2026"
   - Illustrations rules:
     - Use only fictional names and numbers.
     - Put a large diagonal "SAMPLE" mark across each one.
     - Leave out security features: no real QR codes, holograms or seals.
     - Copy the layout from the official sources listed in the research doc.
   - Mark every layout detail you could not confirm in the PR.
3. **What to check (2 documents).** For the Barangay Business Clearance and proof of address, show "What to check" (lucide `ListChecks`) instead. It opens the same dialog with only the checklist from the research doc and no illustration.
4. **Motion.** The dialog uses the existing dialog animation. Respect `prefers-reduced-motion`. Add no other animation.

## You own (edit only these)

- `backend/**`, `backend/openapi/AsikaGo.Api.json`, `frontend/src/lib/api-types.ts`, `frontend/src/lib/queries.ts`
- `frontend/src/features/progress/DocumentRow.tsx`, `DocumentsPage.tsx`, `strings.ts`, `samples/**`
- `frontend/src/features/roadmap/StepDetailPage.tsx`, `stepStrings.ts`

In `DocumentRow.tsx`, do not change the photo upload UI, which belongs to Kei. Add your pieces around it.

## Never edit

`frontend/src/lib/language.tsx`, `App.tsx`, `AppLayout.tsx`, `index.css`, `RoadmapPage.tsx`, `RoadmapNextStepAction.tsx`, `WhereToGo.tsx`, `GuestBanner.tsx`, anything under `features/assessment/` or `features/assistant/`, `router.tsx`, `package.json`, `package-lock.json`, migrations, seed SQL, `docs/decisions.md`. If you need a change in one of these, describe it in the PR under "Needs from Claude".

## Done means

- `dotnet test` passes, and `npm run lint`, `npm test` and `npm run build` in `frontend/` pass.
- You checked in a browser, at 390px wide and on desktop, in both English and Filipino:
  - the reuse pill appears and disappears correctly
  - marking a shared ID ready in step 5 shows it ready in step 10A
  - each sample dialog opens and closes, and works with the keyboard
  - nothing overflows in Filipino

  Attach screenshots to the PR.
- Each PR fills every section of `.github/pull_request_template.md`. There are no Azure Boards tickets for Release 1 (D49), so commit messages and PR titles start with `Release 1:` instead of `AB#`. There is no AI co-author line.
- Stop and report instead of pushing on if you need a new package, a migration, a file you don't own, or CI fails twice for the same reason.

## Report back

End with one line per PR: the PR URL, the head SHA, the check state, and anything under "Needs from Claude".
