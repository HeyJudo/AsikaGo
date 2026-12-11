// Shared timings, so every fold, bar and page fade in the app moves the same way (S7-UX-05).
export const SMOOTH_SPRING = { type: 'spring' as const, bounce: 0, duration: 0.34 }
export const BAR_SPRING = { type: 'spring' as const, bounce: 0, duration: 0.38 }
export const PAGE_FADE = { duration: 0.18, ease: 'easeOut' as const }

// For content that replaces a full-page loader after the route's own fade has already run.
export const CONTENT_FADE = 'motion-safe:animate-in fade-in duration-[180ms]'
