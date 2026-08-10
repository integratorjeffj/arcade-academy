import type { PlayerProfile } from '../domain'
import type { ScreenState } from './screenState'

export interface AppState {
  loaded: boolean
  player: PlayerProfile | null
  pendingDisplayName: string | null
  screen: ScreenState
}

export const initialAppState: AppState = {
  loaded: false,
  player: null,
  pendingDisplayName: null,
  screen: { name: 'welcome' },
}

export type AppAction =
  | { type: 'HYDRATE'; player: PlayerProfile | null }
  | { type: 'SET_PENDING_NAME'; name: string | null }
  | { type: 'CREATE_PLAYER'; player: PlayerProfile }
  | { type: 'UPDATE_PLAYER'; player: PlayerProfile }
  | { type: 'NAVIGATE'; screen: ScreenState }

export function appReducer(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case 'HYDRATE':
      return {
        ...state,
        loaded: true,
        player: action.player,
        screen: action.player ? { name: 'dashboard' } : { name: 'welcome' },
      }
    case 'SET_PENDING_NAME':
      return { ...state, pendingDisplayName: action.name }
    case 'CREATE_PLAYER':
      return { ...state, player: action.player, screen: { name: 'dashboard' } }
    case 'UPDATE_PLAYER':
      return { ...state, player: action.player }
    case 'NAVIGATE':
      return { ...state, screen: action.screen }
    default:
      return state
  }
}
