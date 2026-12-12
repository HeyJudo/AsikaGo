# Piko Mascot Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Put Piko in onboarding, the Ask chat, and the step-done celebration, moving exactly like the approved Rive file, using only `motion` (already installed).

**Architecture:** A Node script converts `docs/design/piko/scene.rml` into a generated TS data file: the shape tree as SVG geometry, every keyframe with its cubic-bezier ease, and the state transition timings. A small runtime samples those keyframes the way the Rive runtime does (continuous time, same bezier curves, linear mix between states over the same milliseconds) and writes SVG `transform` and `opacity` attributes from `motion`'s `useAnimationFrame`, with no React re-render per frame. `scene.rml` stays the source of truth. Re-run the script after editing it.

**Tech Stack:** React 19, `motion` 13.5 (`useAnimationFrame`, `cubicBezier`, `useReducedMotion`), Tailwind, `node --test` with Vite `ssrLoadModule` (existing test style).

**Spec:** `piko-mascot-handoff.md` (Dec 12, 2026) plus the user's answers on Dec 12: `motion` player, exact Rive motion, head-only icon approved, icon background changed to fit the app, no Azure ticket.

## Global Constraints

- No new packages. `motion` and `node:test` only. No `docs/decisions.md` entry needed.
- Branch `feature/piko-mascot` from `origin/main` (4147e92). No `AB#` in commits or the PR.
- Leave the user's other untracked files alone. Commit only `docs/design/piko/scene.rml` from the design folder (the converter reads it), not `rive.yaml`, `build/`, the mp4 or `piko.svg`.
- Only new copy: "Hi, I'm Piko." Existing question titles move into Piko's speech bubble with unchanged wording.
- Piko appears only in onboarding, the Ask chat, step done and all steps done.
- Piko is decorative: `aria-hidden="true"`, no focus, no pointer events. Headings and `role="status"` regions stay as they are.
- Reduced motion = the Rive `Still` pose with no blink. Step-done celebration stays off under reduced motion, as today (`StepDetailPage.tsx:309`).
- Chat icon background: `bg-brand/10` (#E9ECFB on white), replacing `bg-gold`.
- Only the newest answer's Piko moves. Older answers render the still pose and run no frame loop.
- Timings are copied from `scene.rml`, never retyped: 60 fps; Idle 240 frames, Ask in 78, Ask hold 240, Think 180, Cheer 66, Big cheer 175, Blink 270; Face idle 240, Face think 180, Face blink 270.
- State mix times (ms), from `scene.rml` lines 443-498 and 3547-3572: into Cheer or Big cheer 80; between Idle, Ask and Think 220; Ask in to Ask hold 120 at end; Cheer to Idle 180 at end; Big cheer to Idle 220 at end; into Still 0; Still to Idle 200. Face: Idle and Think 220, into Still 0, Still to Idle 200.
- Merge target Dec 14. Freeze Dec 15-20. Demo Dec 21.

## Review Focus

1. **Mood or cue changes mid-transition** (thinking ends while the 220 ms mix is running, a second cheer during a cheer). Expect a smooth blend from the current pose, never a snap. Pinned in Task 2's `transitions` tests.
2. **Reduced motion switched on while Piko is moving.** Expect an immediate cut to the still pose (0 ms, as Rive) and no frame loop afterwards. Pinned in Task 2 and Task 3.
3. **Many answers in one chat.** Expect only the newest answer to animate, so a long chat costs one frame loop, not one per answer. Pinned in Task 5.
4. **360 px width with the longest question title** ("Where are you in the process?") in the bubble. Expect no horizontal scroll and the title fully visible. Checked in Task 7.
5. **Celebration on the last step** when the roadmap query is not cached (user opened the step page directly). Expect the normal cheer, never an error. Pinned in Task 6.

---

## File Structure

| File | Responsibility |
|---|---|
| `frontend/scripts/piko-export.mjs` | Reads `scene.rml`, writes `piko-data.ts`. `--check` exits 1 if the committed file is stale. |
| `frontend/src/components/piko/piko-data.ts` | Generated. Shape trees and animations for artboards `Piko` and `Piko face`. |
| `frontend/src/components/piko/pikoMotion.ts` | Pure functions: sample a track, sample an animation, the state table, mixing. No React. |
| `frontend/src/components/piko/Piko.tsx` | `<Piko>` component: renders the SVG once, drives it per frame. |
| `frontend/tests/pikoExport.test.ts`, `pikoMotion.test.ts`, `piko.test.ts` | Tests. |
| Modified: `AssessmentPage.tsx`, `AskChat.tsx`, `StepCelebration.tsx`, `StepDetailPage.tsx` | Placements. |

Shared component, so it goes in `src/components/` (README, Project structure).

---

### Task 1: Converter and generated data

**Files:**
- Create: `frontend/scripts/piko-export.mjs`, `frontend/src/components/piko/piko-data.ts` (generated)
- Commit from the design folder: `docs/design/piko/scene.rml`
- Test: `frontend/tests/pikoExport.test.ts`

**Interfaces:**
- Produces, exported from `piko-data.ts`:

```ts
export type Ease = 'hold' | readonly [number, number, number, number]
export type Key = { frame: number; value: number; ease: Ease }
export type Track = { node: string; prop: 'x' | 'y' | 'rotation' | 'scaleX' | 'scaleY' | 'opacity'; keys: Key[] }
export type Anim = { name: string; frames: number; loop: boolean; tracks: Track[] }
export type PikoNode = {
  id: string; name: string; x: number; y: number; rotation: number; scaleX: number; scaleY: number; opacity: number
  shape?: { d: string; fill?: string; stroke?: { color: string; width: number; cap: string }; clipBy?: string }
  children: PikoNode[]
}
export type Artboard = { width: number; height: number; root: PikoNode; anims: Record<string, Anim> }
export const PIKO: { full: Artboard; face: Artboard }
```

Rotation stays in radians, as in `scene.rml`. Colours become `#RRGGBB`, and an alpha byte below `FF` becomes `fill-opacity`.

- [ ] **Step 1: Write the failing test** `pikoExport.test.ts`. It runs the script with `--check` and reads `PIKO` via `ssrLoadModule`. Values are hand-copied from `scene.rml`:

```ts
test('timings match scene.rml', () => {
  assert.equal(PIKO.full.anims['Cheer'].frames, 66)
  assert.equal(PIKO.full.anims['Big cheer'].frames, 175)
  assert.equal(PIKO.full.anims['Idle'].loop, true)
  assert.equal(PIKO.full.anims['Cheer'].loop, false)
  assert.equal(PIKO.face.anims['Face think'].frames, 180)
})
test('Idle head bob keys are exact', () => {
  const t = PIKO.full.anims['Idle'].tracks.find((k) => k.node === 'Head' && k.prop === 'y')!
  assert.deepEqual(t.keys.map((k) => [k.frame, k.value]), [[0, -200], [66, -207], [126, -200], [186, -207], [240, -200]])
  assert.deepEqual(t.keys[0].ease, [0.42, 0, 0.58, 1])
})
test('hold keys stay hold', () => {
  const t = PIKO.full.anims['Idle'].tracks.find((k) => k.node === 'Piko' && k.prop === 'y')!
  assert.deepEqual(t.keys, [{ frame: 0, value: 1136, ease: 'hold' }])
})
test('generated file is up to date', () => {
  assert.equal(spawnSync('node', ['scripts/piko-export.mjs', '--check']).status, 0)
})
```

- [ ] **Step 2:** `cd frontend && node --test tests/pikoExport.test.ts`. Expected: FAIL, module not found.

- [ ] **Step 3: Write `scripts/piko-export.mjs`.** Parse with a regex tokenizer over tags (the file is machine-written and flat, with no new package). Key tracks by node `name`, not `id` (names are unique per artboard and readable in tests). Vertex to SVG path:

```
Detached:   out = p + (cos outRotation, sin outRotation) * outDistance
            in  = p + (cos inRotation,  sin inRotation)  * inDistance
Mirrored:   in/out share `rotation` and `distance`, in = p - (cos r, sin r) * distance
Asymmetric: shared `rotation`, separate inDistance/outDistance, in mirrored as above
Straight:   control points = p
Segment i→i+1: C out_i in_{i+1} p_{i+1}; close with Z unless isClosed="false"
Ellipse:    origin-centred (originX/originY 0.5), path via two arcs
Rectangle:  origin-centred, rounded with cornerRadiusTL on all corners (Rive links corners by default; confirm in Task 7)
```

Keep children in file order. Task 7 confirms that draw order matches the Rive renders. Write the output with a `// Generated by scripts/piko-export.mjs from docs/design/piko/scene.rml. Do not edit.` header.

- [ ] **Step 4:** `node scripts/piko-export.mjs && node --test tests/pikoExport.test.ts`. Expected: PASS. Mutation check: change one value in `piko-data.ts` by hand, and the `--check` test must go red. Then revert.

- [ ] **Step 5: Commit**

```bash
git add frontend/scripts/piko-export.mjs frontend/src/components/piko/piko-data.ts frontend/tests/pikoExport.test.ts docs/design/piko/scene.rml
git commit -m "Add Piko data exported from the Rive scene"
```

---

### Task 2: Sampling and state logic

**Files:** Create `frontend/src/components/piko/pikoMotion.ts`. Test: `frontend/tests/pikoMotion.test.ts`.

**Interfaces:**
- Consumes: `Key`, `Anim`, `Track` from Task 1.
- Produces:

```ts
export function sampleKeys(keys: Key[], frame: number): number
export function samplePose(anim: Anim, frame: number): Map<string, number>   // key `${node}.${prop}`
export type PikoState = 'idle' | 'askIn' | 'askHold' | 'think' | 'cheer' | 'bigCheer' | 'still'
export type PikoInputs = { mood: 0 | 1 | 2; reducedMotion: boolean }
export const ANIM_FOR: Record<'full' | 'face', Partial<Record<PikoState, string>>>
export function nextState(board: 'full' | 'face', from: PikoState, inputs: PikoInputs, ended: boolean): { to: PikoState; mixMs: number } | null
export function cueState(cue: 'cheer' | 'bigCheer', reducedMotion: boolean): { to: PikoState; mixMs: number } | null
export function mixPose(from: Map<string, number>, to: Map<string, number>, t: number): Map<string, number>
```

`ANIM_FOR.face` has only `idle`, `think` and `still`, and mood 1 on the face maps to `idle` (the handoff says the face supports moods 0 and 2 only).

- [ ] **Step 1: Write the failing tests.** Values are derived by hand: the ease `[0.42,0,0.58,1]` is symmetric, so at half time it gives exactly 0.5.

```ts
test('midpoint of a symmetric ease is half way', () => {
  assert.equal(sampleKeys(headY, 33), -203.5)          // Idle Head.y keys from Task 1
})
test('hold keeps the earlier value until the next key', () => {
  assert.equal(sampleKeys([{ frame: 0, value: 0, ease: 'hold' }, { frame: 96, value: 5, ease: 'hold' }], 95.9), 0)
})
test('before the first key and after the last, clamp', () => {
  assert.equal(sampleKeys(headY, 300), -200)
})
test('looping anims wrap, one-shots hold the last frame', () => { /* samplePose(Idle, 240+33) equals samplePose(Idle, 33); Cheer at 80 equals Cheer at 66 */ })
test('transitions copy scene.rml', () => {
  assert.deepEqual(nextState('full', 'idle', { mood: 1, reducedMotion: false }, false), { to: 'askIn', mixMs: 220 })
  assert.deepEqual(nextState('full', 'askIn', { mood: 1, reducedMotion: false }, true), { to: 'askHold', mixMs: 120 })
  assert.deepEqual(nextState('full', 'askHold', { mood: 2, reducedMotion: false }, false), { to: 'think', mixMs: 220 })
  assert.deepEqual(nextState('full', 'cheer', { mood: 0, reducedMotion: false }, true), { to: 'idle', mixMs: 180 })
  assert.deepEqual(nextState('full', 'bigCheer', { mood: 0, reducedMotion: false }, true), { to: 'idle', mixMs: 220 })
  assert.equal(nextState('full', 'cheer', { mood: 2, reducedMotion: false }, false), null)   // a cheer finishes before mood applies
  assert.deepEqual(nextState('full', 'think', { mood: 2, reducedMotion: true }, false), { to: 'still', mixMs: 0 })
  assert.deepEqual(nextState('full', 'still', { mood: 0, reducedMotion: false }, false), { to: 'idle', mixMs: 200 })
  assert.deepEqual(cueState('cheer', false), { to: 'cheer', mixMs: 80 })
  assert.equal(cueState('bigCheer', true), null)
})
test('mix is linear', () => {
  assert.equal(mixPose(new Map([['Head.y', -200]]), new Map([['Head.y', -210]]), 0.5).get('Head.y'), -205)
})
```

Read the exact conditions (lines 443-498) before writing `nextState`. If a transition there disagrees with these tests, `scene.rml` wins: fix the test and say so in the PR.

- [ ] **Step 2:** `node --test tests/pikoMotion.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement.** `sampleKeys`: find the segment, `t = (frame - k0.frame) / (k1.frame - k0.frame)`, then `hold` gives `k0.value`, otherwise `k0.value + (k1.value - k0.value) * cubicBezier(...k0.ease)(t)`, with `cubicBezier` imported from `motion`. The ease belongs to the segment's *first* key, as in Rive.
- [ ] **Step 4:** PASS. Mutation check: make `sampleKeys` ignore the ease (linear), and the midpoint test must still pass while `hold` and a non-symmetric ease case fail. Add one case with `[0.16,0.8,0.4,1]` whose expected value you compute by hand from the bezier, so linear goes red.
- [ ] **Step 5: Commit** `git commit -m "Add Piko keyframe sampling and state table"`

---

### Task 3: `<Piko>` component

**Files:** Create `frontend/src/components/piko/Piko.tsx`. Test: `frontend/tests/piko.test.ts`.

**Interfaces:**
- Consumes: `PIKO` (Task 1), everything in Task 2.
- Produces:

```ts
export function Piko(props: {
  board?: 'full' | 'face'          // default 'full'
  mood?: 0 | 1 | 2                 // default 0
  cue?: 'cheer' | 'bigCheer'       // fired once on mount
  still?: boolean                  // render the Still pose, no frame loop (older chat answers)
  className?: string               // sizing comes from the caller
}): JSX.Element
```

- [ ] **Step 1: Failing tests** (SSR, as in `motion.test.ts`):
  - renders one `<svg aria-hidden="true" data-mood="0">` (`data-mood` mirrors the prop, Task 5 reads it) with `viewBox="0 0 1200 1300"` (full) or `"0 0 800 800"` (face). Include the artboard's own offset node, so this matches what the Rive renders show.
  - every node is a `<g data-node="Head">` etc., and the server-rendered pose equals `samplePose(Idle, 0)` (`transform="translate(x y) rotate(deg) scale(sx sy)"`).
  - `still` renders the `Still` (full) or `Face still` pose.
  - the face board has an `EyeRight` `clipPath`.
- [ ] **Step 2:** FAIL.
- [ ] **Step 3: Implement.** Render the tree once, collect `<g>` refs by node name, and keep the current state, the state start time, the previous state and the mix in refs. In `useAnimationFrame((time) => …)` (skipped when `still` or reduced motion): advance frames as `elapsedMs * 60 / 1000`, run `nextState`, sample the current pose, blend it with the outgoing pose during `mixMs` (the outgoing animation keeps advancing, as Rive does), apply the Blink layer last, then write `setAttribute('transform' | 'opacity')`. `useReducedMotion()` true means jump to `still` with no loop. `cue` runs `cueState` once in an effect.
- [ ] **Step 4:** PASS. Mutation check: render without the initial pose and see the transform test go red.
- [ ] **Step 5: Commit** `git commit -m "Add Piko component driven by motion"`

---

### Task 4: Onboarding

**Files:** Modify `frontend/src/features/assessment/AssessmentPage.tsx` (StepFrame 121-150, intro 508, describe 563-642, questions 647-792). Test: extend `frontend/tests/assessment.test.ts`.

- [ ] **Step 1: Failing tests:**
  - intro step: the HTML contains `Hi, I&#x27;m Piko.` and one Piko svg above the "Let's map your route." heading.
  - name, type, category and status steps: the `<h1>` sits inside the bubble element (`data-piko-bubble`) next to a Piko svg. Heading text is unchanged and the h1 still gets focus (existing `headingRef`).
  - describe step: the 48 px Sparkles at line 568 is gone and replaced by the asking Piko with the same bubble. While extracting, the 40 px Sparkles at 623 becomes `<Piko board="face" mood={2}>` at `size-10`.
  - the suggested-value Sparkles at 345 is still there.
  - "Here's your route." has no Piko.
- [ ] **Step 2:** FAIL.
- [ ] **Step 3: Implement.** Add `asking?: boolean` to `StepFrame`. When it is true, render `flex items-end gap-3` with `<Piko mood={1} className="h-24 w-auto shrink-0" />` and the bubble `relative min-w-0 flex-1 rounded-2xl rounded-bl-md border border-cream-deep bg-white px-4 py-3` (the chat answer bubble style), with the h1 inside at `text-xl sm:text-2xl`. Intro: `<Piko className="h-40 w-auto" />` plus `<p className="text-sm font-semibold text-navy">Hi, I'm Piko.</p>` passed as `lead`. Piko remounts with each step (StepFrame is keyed), so "Ask in" plays on every new question. That is intended.
- [ ] **Step 4:** PASS. Mutation check: drop `asking` from one step and see its test go red.
- [ ] **Step 5: Commit** `git commit -m "Show Piko in onboarding"`

---

### Task 5: Ask chat

**Files:** Modify `frontend/src/features/assistant/AskChat.tsx` (154, 172, 192). Test: extend `frontend/tests/assistant.test.ts`.

- [ ] **Step 1: Failing tests:**
  - header and empty state: `<Piko board="face">` inside a `bg-brand/10` box with the existing sizes and radii (`size-10 rounded-xl`, `size-12 rounded-2xl`). No `bg-gold` left on these icons.
  - with three answered turns, only the last answer's Piko lacks `still`. The others render the Still pose.
  - the newest turn while `status === 'streaming'` has mood 2 (`data-mood="2"` on the svg), and mood 0 once done.
- [ ] **Step 2:** FAIL.
- [ ] **Step 3: Implement.** Swap the three `Sparkles` for a `bg-brand/10` wrapper span holding `<Piko board="face" …>`, keeping each wrapper's current size, radius and padding. Remove the `Sparkles` import if nothing else uses it.
- [ ] **Step 4:** PASS. Mutation check: drop `still` from older turns and see the test go red.
- [ ] **Step 5: Commit** `git commit -m "Show Piko in the Ask chat"`

---

### Task 6: Step done and all steps done

**Files:** Modify `frontend/src/features/roadmap/StepCelebration.tsx` and `StepDetailPage.tsx:87,109,309`. Test: extend `frontend/tests/motion.test.ts`.

**Interfaces:** `StepCelebration({ big, onEnd }: { big: boolean; onEnd: () => void })`.

Durations: step done 1.4 s (0.1 s fade in, the 1.1 s Cheer, 0.2 s fade out). All steps done 3.2 s (0.1 s in, the 2.9 s Big cheer with its confetti, 0.2 s out). Overlay `times` are computed from those numbers.

- [ ] **Step 1: Failing tests:**
  - `StepCelebration` renders a Piko svg and no longer renders the check burst.
  - `big` false gives overlay duration 1.4. `big` true gives 3.2 and `cue="bigCheer"`.
  - `StepDetailPage`: marking the last remaining step done celebrates with `big`. With no cached `['roadmap']` data it celebrates with `big` false.
- [ ] **Step 2:** FAIL.
- [ ] **Step 3: Implement.** In `StepDetailContent`, read `useRoadmap()` data. In the `onSuccess` at line 309, compute `big = !!roadmap && roadmap.steps.every((s) => s.status === 'Completed' || Number(s.number) === Number(step.number))`. Store `celebrating` as `null | 'cheer' | 'big'`. Keep `!reducedMotion` gating as is. The overlay keeps `aria-hidden`, `pointer-events-none`, `fixed inset-0 z-30`, centred, with Piko at `h-64 w-auto`.
- [ ] **Step 4:** PASS. Mutation check: hard-code `big = false` and see the last-step test go red.
- [ ] **Step 5: Commit** `git commit -m "Celebrate done steps with Piko"`

---

### Task 7: Fidelity and live check

No new code unless it finds a defect. If it does, fix it in the task that owns the code, with a failing test first.

- [ ] **Step 1: Frame match.** For Idle, Ask in, Think, Cheer and Big cheer, render the SVG pose at frames 0, ¼, ½ and ¾ of each animation next to the matching Rive frame in `docs/design/piko/build/f/` (work out the frame stride from the file count first: `idle` has 120 files for 240 frames, so `idle-033.png` = frame 66). Use `html_preview` at the same size. Expected: same silhouette and position. Only anti-aliasing may differ. Check draw order and the rectangle corners here.
- [ ] **Step 2: Smoothness.** Run `npm run dev`, then record Idle → Ask → Think → Cheer in the browser at 60 fps and compare with `docs/design/piko/piko-showcase.mp4`. Expected: no snaps at state changes, and the same timing by eye.
- [ ] **Step 3: Live pass** with the `e2e-testing` skill, guest sign-in, at 360 px and desktop: onboarding intro and each question (no horizontal scroll), chat with 3 questions (only the newest Piko moves), mark a step done, mark the last step done. Repeat once with reduced motion on.
- [ ] **Step 4: Verify:** `cd frontend && npm test && npm run lint && npm run build`. Read the output. Then run `impeccable detect --json --changed`.
- [ ] **Step 5: Review:** `/ponytail-review`, then `/code-review`. No security pass, because the diff has no auth, input, network or dependency changes.
- [ ] **Step 6: PR** via `gh` after the user asks to push, with before/after screenshots at 360 px and desktop, and no `AB#`.
