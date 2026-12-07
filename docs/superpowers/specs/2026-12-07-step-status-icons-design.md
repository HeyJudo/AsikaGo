# S7-UX-06 (AB#157) Icons for steps and status: design

Approved by Jude, 2026-12-07.

## Intent

Icons on the roadmap step list and step detail header should match AsikaGo's existing UI and feel fun to use: they move, and the "done" moment can sound and vibrate. Clear first, fun second.

## Goals

- One icon per step, chosen by agency (DTI / SEC, barangay, zoning, fire, City Hall, BIR, and so on), from a frontend map keyed by step id. No schema change.
- Status icons used the same way everywhere: done, may not apply, next step.
- Icons animate on tap (and hover on desktop). "Done" plays a sound and a short vibration.

## Non-goals

- AB#156's other animations (page fade, bars, celebration, folds). Later.
- Icons on document rows (ticket says none).
- Paid Jiggicons icons.

## Anti-goals

- Two icon sets that read as two different apps.
- Sound or vibration on every tap. Feedback that users learn to ignore.
- Any animation that delays the state change.

## Constraints

- Ticket AB#157 rules: before and after screenshots, approved by Keisuke. Icons next to text are `aria-hidden`; icons alone have a label.
- New npm package `jiggicons-react` (free 80 icons only). Approved by Jude as an exception to "no new npm package". Record as D30 in the AB#157 PR; the team runs `npm install`.
- animate-ui icons are copied in through `shadcn` (already a devDependency) and use `motion` (installed).
- Respect `prefers-reduced-motion` (both libraries do).
- Vibration API works on Android Chrome only. iPhone gets motion only.

## Approaches

| | Approach | Trade-off | Decision |
|---|---|---|---|
| A | animate-ui Lucide for agency icons, Jiggicons for status icons where the free set has them | Two sets, clash risk, tested in the mockup | **Picked** |
| B | All Jiggicons | One set with sound, but agency shapes need the paid licence | Dropped: free tier only |
| C | animate-ui only, own Web Audio sounds | No new package | Dropped: Jude wants Jiggicons |

## Decided

- Lucide stroke width 1.5 to match Jiggicons' 1.5 outline.
- Sound only on "done". Vibration about 15 ms in the same tap handler.
- Status icons fall back to Lucide where the free 80 has no match.

## Mockup step (before build)

GPT-6.2 Sol builds one HTML file in the scratchpad: the free-80 gallery, the step list and the step detail header at 360 px in AsikaGo's colours and Poppins, tap to play motion and sound. Lucide motion is approximated with Lucide + `motion` from a CDN. Jude picks icons from it.

## Left to the builder

- Exact agency to icon mapping per step id (from the mockup pick).
- Which free Jiggicons cover done, next, may not apply.
