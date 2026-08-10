const PREFIX = 'arcade-academy:tutorial-seen:'

/** Plain localStorage, separate from PlayerRepository -- purely a UI nicety, not player progress. */
export function hasTutorialBeenSeen(key: string): boolean {
  try {
    return window.localStorage.getItem(PREFIX + key) === '1'
  } catch {
    return false
  }
}

export function markTutorialSeen(key: string): void {
  try {
    window.localStorage.setItem(PREFIX + key, '1')
  } catch {
    // localStorage unavailable -- tutorial simply shows again next time, not fatal
  }
}
