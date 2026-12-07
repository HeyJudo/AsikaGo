export function buzz(nav: Pick<Navigator, 'vibrate'> | undefined = globalThis.navigator): void {
  try {
    nav?.vibrate?.(15)
  } catch {
    // Some browsers throw when vibrate is called outside a user gesture.
  }
}
