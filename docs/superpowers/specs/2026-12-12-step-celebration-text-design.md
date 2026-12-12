# Step celebration: smaller Piko, a cheer line, louder confetti

## Why

Marking a roadmap step done shows Piko over the whole screen, which feels too
big. A short cheer under him (like Duolingo's pop-ups) makes the moment read as
a congratulation. The confetti should be clearly visible, and the last step
should tie to the tagline "Guiding you up, from A to Biz."

## Approaches

- **Extend the existing `motion` overlay** (picked): `StepCelebration` already
  draws the burst with `motion`; no new dependency.
- canvas-confetti: a new dependency for what `motion` already does.
- CSS keyframes: a second animation system next to `motion`.

## Design

- Piko: `w-[min(60vw,15rem)]` (was `w-[min(90vw,26rem)]`), stacked over the text
  in a centred column.
- Cheer, picked once when the overlay opens:
  - regular steps: random from Great!, Nice!, Awesome!, Amazing!, Good job!,
    Well done!, Nailed it!, One step closer!, never the same twice in a row;
  - last step: always "You made it to Biz!".
  - Poppins, `text-navy font-extrabold text-2xl md:text-3xl` on a cream pill so confetti never crosses it; pops in at 1.5 s
    (with Piko's confetti), scale about 0.6 to 1 with a small overshoot, fades
    out with the overlay.
- Confetti: bigger pieces, strips and squares, Piko's four colours.
  - regular steps: about 30 pieces burst from Piko at 1.5 s;
  - last step: about 80 pieces burst screen-wide at 1.5 s plus about 40 pieces
    raining from the top edge across the width.
- Unchanged: 3.2 s length, `aria-hidden` overlay (the Done box's
  `role="status"` is what screen readers hear), nothing with reduced motion,
  `StepCelebration` props (`big`, `onEnd`).

## Non-goals

Naming the step, Filipino copy, a live region, a longer celebration.

## Left to the builder

Exact spring values, piece reach and rain timing, provided all motion ends
inside the 3.2 s overlay.
