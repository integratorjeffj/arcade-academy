import { useEffect, useRef } from 'react'

/**
 * Drives a game's tick via requestAnimationFrame. When `paused` is true
 * (untimed accessibility mode, or the player pressed Pause), the loop simply
 * stops calling onTick and waits for input -- there is no penalty and no
 * catch-up jump when it resumes.
 */
export function useGameLoop(onTick: (deltaMs: number) => void, paused: boolean) {
  const onTickRef = useRef(onTick)

  useEffect(() => {
    onTickRef.current = onTick
  }, [onTick])

  useEffect(() => {
    if (paused) return

    let rafId: number
    let lastTimestamp: number | null = null

    function frame(now: number) {
      if (lastTimestamp !== null) {
        onTickRef.current(now - lastTimestamp)
      }
      lastTimestamp = now
      rafId = requestAnimationFrame(frame)
    }

    rafId = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(rafId)
  }, [paused])
}
