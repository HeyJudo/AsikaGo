# All documents and DocumentRow design (AB#152 S7-UX-01, AB#153 S7-UX-02)

Approved by Jude, December 7, 2026. Ticket text: `docs/AsikaGo_Sprint7_Final_Ticket_Breakdown_v1.0.md`, sections S7-UX-01 and S7-UX-02. This doc adds the layout and behaviour the tickets leave open.

## Who it is for

- Aspiring owner, unsure what papers exist. Needs to see what to bring next, not all 30+ documents at once.
- Existing owner tracking gaps. Needs "what is still missing" per step, fast.

The page answers one question first: what do I still need, starting with the next step.

## AB#152: DocumentRow (build first)

One component in `frontend/src/features/progress/` (or `roadmap/`, next to its first user), used by step detail "What to bring" and All documents.

```
☐  Insurance policy (CGL)                         ⓘ
   Comprehensive general liability, from your insurer   ← smaller, muted
```

- 44 px tap target on the checkbox and the whole label. The checkbox is the existing one, unchanged behaviour (D17, D19).
- Description under the name, `text-sm text-muted-foreground`. No description, no second line.
- Source behind a Lucide `Info` button (44 px target, 16 px icon). Opens a small popover (radix, already installed): source name, "Checked <date>", link with `target="_blank" rel="noopener noreferrer"`.
- If every document in the step has the same source, the row hides the icon and the source shows once under the "What to bring" heading.
- Leave a slot on the right / under the description for AB#141's photo button and thumbnails. An empty `children` slot is enough. No placeholder UI.
- "Only for some businesses (N)" fold: docs whose name starts with `If your business` (same check `RoadmapPage.tsx` uses). Closed by default, last in the list, opens to normal rows.
- Checked state: the check fills with a short spring. Name stays readable (no strikethrough, people re-read what they have).

## AB#153: All documents, layout 1 ("Next card, everything else quiet")

Stacked on the AB#152 branch. Mobile first, 360 px.

```
All documents
┌────────────────────────────────┐
│ 8 of 14 ready            57%   │  summary card
│ ██████████░░░░░░░              │  gold bar, the only gold on screen
│ +19 only for some businesses   │  muted, only when > 0
└────────────────────────────────┘
NEXT                               small uppercase muted label
┌────────────────────────────────┐  the only raised (white, shadow) card
│ (2) Barangay Clearance         │
│     2 missing · 3 of 5 ready   │
│                                │
│ ☐ Insurance policy (CGL)    ⓘ  │  missing docs first, DocumentRow
│ ☐ Renovation clearance      ⓘ  │
│                                │
│ Ready (3)                   ⌄  │  closed fold, ready docs
│ Only for some businesses (4) ⌄ │  closed fold (AB#152)
│ [ Open step 2  → ]             │  existing brand button
└────────────────────────────────┘
COMING UP
┌────────────────────────────────┐  one flat card, rows split by hairlines
│ (3) Fire Safety    4 missing › │
│ ─────────────────────────────  │
│ (4) Sanitary       3 missing › │
└────────────────────────────────┘
DONE
  ✓ Step 1 DTI · 5 of 5        ›   plain rows on the page background
```

### Rules

- **Next** = the first step whose status is not done. It is open. If every step is done, there is no Next card and Done rows sit under the summary.
- **Coming up** rows open in place on tap and show the same content as the Next card (missing, Ready fold, some-businesses fold, Open step button). Only one Coming up step open at a time is not required. Keep it simple.
- **Done** rows read "Step 1, DTI Business Name Registration, done, 5 of 5 ready" to screen readers (visible text may be shorter) and open on tap.
- Inside an open step: missing docs first, then "Ready (N)" fold, then "Only for some businesses (N)" fold. A step with nothing missing shows the ready docs directly, no fold.
- "N missing" and "X of Y ready" leave out unchecked some-businesses docs, same rule as the top count.

### Top count (D28)

Computed in the frontend from `docs.steps`, no API change:

- total = docs not in the some-businesses group + some-businesses docs the user checked
- ready = checked docs (D19 unchanged)
- under the bar: `+{unchecked some-businesses count} only for some businesses`

Step progress (D18) is untouched. Add D28 to `docs/decisions.md` in the AB#153 PR.

### Motion (apple-design)

- Folds and row opens: `motion` spring on height + opacity, interruptible (tap again mid-open reverses).
- Checking a doc updates "N missing" and the top count in place.
- When the last missing doc is checked, the step stays where it is and shows done. It does not move to Done until the next visit. Moving it under the user's finger breaks spatial memory.
- `prefers-reduced-motion`: no springs, instant open.
- No confetti, no bounce on the page.

### Visual (Impeccable, Operate mode; design-taste)

- Existing tokens only: cream page, white Next card, navy text, gold bar, brand buttons, Poppins.
- Hierarchy by spacing and size, not borders: 24-32 px between sections, 12-16 px inside cards.
- One raised card (Next). Coming up is a flat white card with hairline dividers. Done is plain rows.
- One icon family: Lucide. If AB#157's `StatusIcon` is on `main` when you build, use it for step status. Otherwise use Lucide and leave a note in the PR.
- No em dashes in UI copy.

### 360 px first screen

A new user sees the summary card and the Next card's missing documents without scrolling. The guest banner must not push the Next card below the fold. Compact it or move it under the Next card.

## Tests

`frontend/tests/` with the existing `ssrLoadModule` + `renderToStaticMarkup` pattern (`guestBanner.test.ts`, `documents.test.ts`):

- DocumentRow: description shown, source icon hidden when shared source, some-businesses fold count.
- All documents: first not-done step is open, done step renders one line, D28 count and "+N only for some businesses" line, missing docs before ready docs.
