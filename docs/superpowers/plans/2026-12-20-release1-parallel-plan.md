# Release 1 parallel plan: Claude (local) and Capy (cloud)

Outcome for the user: "Kaya ko pala ito." Demo recording Dec 21. Freeze exception logged as D49.

## Who owns what

Split rule: Capy works from GitHub in the cloud and cannot see the Pencil file or local untracked files. Claude works locally, has the Pencil designs and a local browser. So Claude takes the design-heavy screens and the shared language setup. Capy takes the backend change and the document screens, which it can build from a written spec.

| Slice | Owner | Depends on |
|---|---|---|
| M0. `release1` branch, commit the guides, language contract file, D49 | Claude | nothing. Runs first, about 20 min |
| M1. Language switch in the top bar and onboarding, remembered on the device | Claude | M0 |
| M2. Roadmap Journey Card (`docs/design/release1/journey-card-*.webp`) | Astra worker | M0 |
| M3. Shop tiles on the onboarding intro (`docs/design/release1/onboarding-tiles*.webp`) | Neon worker | M0 |
| M4. Filipino strings for every file Claude owns | Claude | M1 to M3 |
| C1. Smart document reuse, backend and API | Capy | nothing. Starts immediately |
| C2. Reuse pill, "See sample" for 3 documents, 2 checklists, Filipino strings for its files | Capy | C1 and M0 |
| V. Browser check of the integrated `release1`, EN and FIL, phone and desktop | Claude | all |

Agents running at once: Claude as orchestrator, the Astra and Neon workers, and Capy (outside Claude's control).

## File ownership (the conflict guard)

Only the owner edits a file. Anyone who needs a change in someone else's file asks in the PR instead of editing it.

| Files | Owner |
|---|---|
| `backend/**`, `backend/openapi/AsikaGo.Api.json`, `frontend/src/lib/api-types.ts`, `frontend/src/lib/queries.ts` | Capy |
| `frontend/src/features/progress/DocumentRow.tsx`, `DocumentsPage.tsx`, `frontend/src/features/roadmap/StepDetailPage.tsx`, new files under `frontend/src/features/progress/samples/`, `frontend/src/features/progress/strings.ts`, `frontend/src/features/roadmap/stepStrings.ts` | Capy |
| `frontend/src/lib/language.tsx`, `frontend/src/app/App.tsx`, `frontend/src/app/AppLayout.tsx`, `frontend/src/index.css` | Claude |
| `frontend/src/features/roadmap/RoadmapPage.tsx`, `RoadmapNextStepAction.tsx`, `nextStepAction.ts`, roadmap strings file, `WhereToGo.tsx` (Kei, flag), `GuestBanner.tsx` (Kei, flag) | Claude |
| `frontend/src/features/assessment/**` (Seth owns the describe step, flag) | Claude |
| `docs/decisions.md`, `docs/translation-guide.md`, `docs/research/document-samples.md` | Claude |
| `package.json`, `package-lock.json`, `router.tsx`, EF migrations, seed SQL | nobody |
| `frontend/src/features/assistant/**` | nobody. The assistant stays English in Release 1 |

## Shared contract 1: language

Claude commits this file in M0. Capy imports it and never edits it.

```ts
// frontend/src/lib/language.tsx
export type Lang = 'en' | 'fil'
export function LanguageProvider(props: { children: React.ReactNode }): JSX.Element
export function useLanguage(): { lang: Lang; setLang: (lang: Lang) => void }
export function useStrings<T>(table: Record<Lang, T>): T // returns table[lang]
```

- The default is `'en'`. The choice is saved in localStorage under `asikago.lang`. The provider sets `<html lang>` to `en` or `fil`.
- Strings live next to the feature in a `strings.ts`, never in a shared dictionary:

```ts
const en = {
  seeSample: 'See sample',
  alsoNeededIn: (steps: number[]) => `Also needed in step ${steps.join(', ')}`,
}
export const documentStrings: Record<Lang, typeof en> = { en, fil: { /* same keys */ } }
// in a component: const s = useStrings(documentStrings)
```

- Every key exists in both languages. `typeof en` makes a missing key a type error.
- Filipino follows `docs/translation-guide.md`. Do not use `Intl.PluralRules('fil')`. Write one string that fits every count.

## Shared contract 2: smart document reuse API

Capy builds this in C1. Claude's screens only read the existing counts, which update on their own.

- New static map in `backend/src/AsikaGo.Api/Features/Roadmap/SharedDocuments.cs`, from requirement ID to a shared document key (the `BusinessLogos.Presets` pattern). No migration and no seed change.
- Only map requirements that are the same physical document the user carries. "Valid IDs and TIN of every owner" stays separate.
- `RequirementResponse` gains two init properties, defaulting so old clients still work:
  - `string? SharedDocumentKey`
  - `IReadOnlyList<int> AlsoNeededInSteps` (the other step numbers in this user's roadmap that need the same document, without the current step, ascending, `[]` when none)
- `PUT /roadmap/requirements/{requirementId}` with `isPrepared` sets every requirement in the user's roadmap that has the same key, in one save, through the D48 entity methods. Still returns 204.
- The not-applicable endpoint stays per requirement and does not sync.
- After a mark-ready, `useUpdateRequirement` invalidates every `['roadmap-step']` query, not only the current step.
- Run `dotnet build`, then `npm run gen:api`, and commit both generated files.

## Branches and merging

- Claude creates `release1` from `main` in M0 and pushes it with the contract file, the guides and the design images in `docs/design/release1/`.
- Capy branches `feature/release1-document-reuse` (C1) and `feature/release1-document-samples` (C2) from `release1`, and opens its PRs into `release1`.
- No Azure Boards tickets (D49). Commit messages and PR titles start with `Release 1:`.
- Claude's workers: GPT-6.3 Astra (medium, standard speed) and Gemini Neon, each in its own worktree from `release1`. Claude reviews and merges into `release1`.
- Claude's slices go to their own branches with PRs into `release1`.
- Nobody merges to `main` overnight. Jude reviews in the morning and merges `release1` into `main` in one PR.

## Stop rules (both agents)

Stop and report instead of pushing on if any of these happen:

- A new package is needed.
- A file outside your ownership needs a change.
- A migration or seed change seems necessary.
- CI fails twice for the same reason.
- You are stuck on the same problem for 20 minutes.
