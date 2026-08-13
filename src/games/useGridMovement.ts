import { useEffect, useRef } from 'react'

export type Direction = 'up' | 'down' | 'left' | 'right'

export interface GridPosition {
  row: number
  col: number
}

const KEY_DIRECTIONS: Record<string, Direction> = {
  ArrowUp: 'up',
  w: 'up',
  W: 'up',
  ArrowDown: 'down',
  s: 'down',
  S: 'down',
  ArrowLeft: 'left',
  a: 'left',
  A: 'left',
  ArrowRight: 'right',
  d: 'right',
  D: 'right',
}

/**
 * Binds arrow keys and WASD to a move callback while enabled. Discrete
 * steps only -- one keypress moves one cell, no held-key repeat physics.
 * Deliberately global (window-level) so the player doesn't need to focus
 * a specific element first, matching how a real arcade game reads input.
 */
export function useGridMovementKeys(onMove: (direction: Direction) => void, enabled: boolean): void {
  const onMoveRef = useRef(onMove)
  useEffect(() => {
    onMoveRef.current = onMove
  }, [onMove])

  useEffect(() => {
    if (!enabled) return
    function handleKeyDown(event: KeyboardEvent) {
      const direction = KEY_DIRECTIONS[event.key]
      if (!direction) return
      event.preventDefault()
      onMoveRef.current(direction)
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [enabled])
}

/**
 * Binds Enter and Space to a single "action" callback (commit a lane, pick
 * up/drop a card) while enabled. Kept separate from movement keys since each
 * game gives this a different meaning.
 */
export function useActionKey(onAction: () => void, enabled: boolean): void {
  const onActionRef = useRef(onAction)
  useEffect(() => {
    onActionRef.current = onAction
  }, [onAction])

  useEffect(() => {
    if (!enabled) return
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key !== 'Enter' && event.key !== ' ') return
      event.preventDefault()
      onActionRef.current()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [enabled])
}

export function stepPosition(position: GridPosition, direction: Direction): GridPosition {
  switch (direction) {
    case 'up':
      return { row: position.row - 1, col: position.col }
    case 'down':
      return { row: position.row + 1, col: position.col }
    case 'left':
      return { row: position.row, col: position.col - 1 }
    case 'right':
      return { row: position.row, col: position.col + 1 }
  }
}

export function clampPosition(position: GridPosition, rows: number, cols: number): GridPosition {
  return {
    row: Math.max(0, Math.min(rows - 1, position.row)),
    col: Math.max(0, Math.min(cols - 1, position.col)),
  }
}

export function samePosition(a: GridPosition, b: GridPosition): boolean {
  return a.row === b.row && a.col === b.col
}
