// The API sleeps on Render's free tier and can take up to a minute to wake (S7-UX-07, AB#161).
export const WAKING_AFTER_MS = 5_000
export const SLOW_AFTER_MS = 60_000

export function loaderStage(elapsedMs: number): 'loading' | 'waking' | 'slow' {
  if (elapsedMs >= SLOW_AFTER_MS) return 'slow'
  return elapsedMs >= WAKING_AFTER_MS ? 'waking' : 'loading'
}
