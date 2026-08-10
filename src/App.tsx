import { useEffect, useMemo, useReducer, useState } from 'react'
import type { BossResult, ChallengeResult, PlayerProfile, PlayerSettings } from './domain'
import { createPlayerProfile } from './domain'
import { LocalStoragePlayerRepository } from './persistence'
import { ConsoleAnalyticsSink, InMemoryAnalyticsSink, MultiAnalyticsSink } from './analytics'
import {
  getAllProviders,
  getBossChallenge,
  getBossChallengeProviderMap,
  getChallenge,
  getCourse,
} from './content/registry'
import { previewProviders } from './content/previewProviders'
import './content'
import { appReducer, initialAppState } from './app/appReducer'
import type { ScreenState } from './app/screenState'
import { applyChallengeResult } from './app/applyChallengeResult'
import { applyBossResult } from './app/applyBossResult'
import { Shell, type ShellNavTarget } from './components/Shell'
import { WelcomeScreen } from './screens/WelcomeScreen'
import { ProviderSelectScreen } from './screens/ProviderSelectScreen'
import { DashboardScreen } from './screens/DashboardScreen'
import { ProgressionMapScreen } from './screens/ProgressionMapScreen'
import { GameScreen } from './screens/GameScreen'
import { BossGame } from './games/boss/BossGame'
import { ResultsScreen } from './screens/ResultsScreen'
import { ProfileScreen } from './screens/ProfileScreen'
import { SettingsScreen } from './screens/SettingsScreen'
import { audioEngine } from './audio/AudioEngine'

const repository = new LocalStoragePlayerRepository()
const analytics = new MultiAnalyticsSink([new ConsoleAnalyticsSink(), new InMemoryAnalyticsSink()])

function App() {
  const [state, dispatch] = useReducer(appReducer, initialAppState)
  const [sessionId] = useState(() => crypto.randomUUID())

  useEffect(() => {
    const loaded = repository.load()
    if (loaded && !loaded.sessionIds.includes(sessionId)) {
      const withSession = { ...loaded, sessionIds: [...loaded.sessionIds, sessionId] }
      repository.save(withSession)
      dispatch({ type: 'HYDRATE', player: withSession })
    } else {
      dispatch({ type: 'HYDRATE', player: loaded })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (state.loaded && state.player) repository.save(state.player)
  }, [state.loaded, state.player])

  useEffect(() => {
    const root = document.documentElement
    root.classList.toggle('high-contrast', state.player?.settings.highContrast ?? false)
  }, [state.player?.settings.highContrast])

  useEffect(() => {
    const root = document.documentElement
    root.classList.toggle('reduce-motion', state.player?.settings.reducedMotion ?? false)
  }, [state.player?.settings.reducedMotion])

  useEffect(() => {
    audioEngine.setMuted(state.player?.settings.muted ?? true)
  }, [state.player?.settings.muted])

  const bossChallengeProviderId = useMemo(() => getBossChallengeProviderMap(), [])

  if (!state.loaded) return null

  if (state.screen.name === 'welcome') {
    return (
      <WelcomeScreen
        onContinue={(name) => {
          dispatch({ type: 'SET_PENDING_NAME', name })
          dispatch({ type: 'NAVIGATE', screen: { name: 'provider-select' } })
        }}
      />
    )
  }

  if (state.screen.name === 'provider-select' && !state.player) {
    return (
      <ProviderSelectScreen
        onSelect={(providerId) => {
          const player = createPlayerProfile({
            playerId: crypto.randomUUID(),
            displayName: state.pendingDisplayName,
            providerId,
            sessionId,
          })
          dispatch({ type: 'CREATE_PLAYER', player })
        }}
      />
    )
  }

  const player = state.player
  if (!player) return null

  const course = getCourse(player.providerId)
  const provider = [...getAllProviders(), ...previewProviders].find(
    (p) => p.id === player.providerId,
  )
  if (!course || !provider) return null

  function updatePlayer(next: PlayerProfile) {
    dispatch({ type: 'UPDATE_PLAYER', player: next })
  }

  function navigate(screen: ScreenState) {
    dispatch({ type: 'NAVIGATE', screen })
  }

  switch (state.screen.name) {
    case 'provider-select':
      return (
        <ProviderSelectScreen
          onSelect={(providerId) => {
            updatePlayer({ ...player, providerId })
            analytics.track({
              type: 'provider_changed',
              previousProviderId: player.providerId,
              newProviderId: providerId,
              timestamp: Date.now(),
            })
            navigate({ name: 'dashboard' })
          }}
        />
      )

    case 'dashboard':
      return (
        <Shell active="dashboard" onNavigate={(target) => navigate(shellTargetToScreen(target))}>
          <DashboardScreen
            profile={player}
            provider={provider}
            course={course}
            onPlayChallenge={(challengeId) => {
              const challenge = getChallenge(player.providerId, challengeId)
              if (challenge) {
                analytics.track({
                  type: 'challenge_started',
                  challengeId,
                  gameMode: challenge.gameMode,
                  difficulty: challenge.difficulty,
                  timestamp: Date.now(),
                })
              }
              navigate({ name: 'game', challengeId })
            }}
            onOpenProgressionMap={() => navigate({ name: 'progression-map' })}
            onOpenProfile={() => navigate({ name: 'profile' })}
          />
        </Shell>
      )

    case 'progression-map':
      return (
        <Shell
          active="progression-map"
          onNavigate={(target) => navigate(shellTargetToScreen(target))}
        >
          <ProgressionMapScreen
            profile={player}
            course={course}
            onBack={() => navigate({ name: 'dashboard' })}
            onPlayBoss={(bossChallengeId) => navigate({ name: 'boss', bossChallengeId })}
          />
        </Shell>
      )

    case 'profile':
      return (
        <Shell active="profile" onNavigate={(target) => navigate(shellTargetToScreen(target))}>
          <ProfileScreen
            profile={player}
            course={course}
            onBack={() => navigate({ name: 'dashboard' })}
          />
        </Shell>
      )

    case 'settings':
      return (
        <Shell active="settings" onNavigate={(target) => navigate(shellTargetToScreen(target))}>
          <SettingsScreen
            profile={player}
            onUpdateSettings={(patch: Partial<PlayerSettings>) =>
              updatePlayer({ ...player, settings: { ...player.settings, ...patch } })
            }
            onSwitchProvider={(providerId) => {
              updatePlayer({ ...player, providerId })
              analytics.track({
                type: 'provider_changed',
                previousProviderId: player.providerId,
                newProviderId: providerId,
                timestamp: Date.now(),
              })
            }}
            onResetProgress={() => {
              repository.clear()
              dispatch({ type: 'HYDRATE', player: null })
            }}
            onExportProgress={() => exportProgressAsJson(player)}
            onBack={() => navigate({ name: 'dashboard' })}
          />
        </Shell>
      )

    case 'game': {
      const challenge = getChallenge(player.providerId, state.screen.challengeId)
      if (!challenge) {
        navigate({ name: 'dashboard' })
        return null
      }
      return (
        <GameScreen
          challenge={challenge}
          untimed={player.settings.untimedMode}
          onExit={() => navigate({ name: 'dashboard' })}
          onComplete={(result: ChallengeResult) => {
            const { profile: nextProfile, outcome } = applyChallengeResult({
              profile: player,
              result,
              sessionId,
              now: Date.now(),
              bossChallengeProviderId,
            })
            updatePlayer(nextProfile)
            audioEngine.playSuccess()
            if (outcome.newLevel > outcome.previousLevel) audioEngine.playLevelUp()
            if (outcome.badgesEarned.length > 0) audioEngine.playBadge()
            analytics.track({
              type: 'challenge_completed',
              challengeId: result.challengeId,
              gameMode: result.gameMode,
              difficulty: result.difficulty,
              accuracy: result.accuracy,
              xpAwarded: outcome.xpAwarded,
              timestamp: Date.now(),
            })
            if (result.accuracy < 0.55) {
              analytics.track({
                type: 'challenge_failed',
                challengeId: result.challengeId,
                gameMode: result.gameMode,
                difficulty: result.difficulty,
                accuracy: result.accuracy,
                timestamp: Date.now(),
              })
            }
            navigate({ name: 'results', kind: 'challenge', result, outcome })
          }}
        />
      )
    }

    case 'boss': {
      const bossChallenge = getBossChallenge(player.providerId, state.screen.bossChallengeId)
      const bossLevel = course.levels.find((l) => l.id === bossChallenge?.levelId)
      if (!bossChallenge || !bossLevel) {
        navigate({ name: 'dashboard' })
        return null
      }
      return (
        <BossGame
          bossChallenge={bossChallenge}
          skillIds={bossLevel.skillIds}
          onExit={() => navigate({ name: 'dashboard' })}
          onComplete={(result: BossResult) => {
            const { profile: nextProfile, outcome } = applyBossResult({
              profile: player,
              result,
              now: Date.now(),
              bossChallengeProviderId,
            })
            updatePlayer(nextProfile)
            audioEngine.playSuccess()
            if (outcome.newLevel > outcome.previousLevel) audioEngine.playLevelUp()
            if (outcome.badgesEarned.length > 0) audioEngine.playBadge()
            analytics.track({
              type: 'boss_challenge_completed',
              bossChallengeId: result.bossChallengeId,
              rubricScore: result.rubricScore,
              timestamp: Date.now(),
            })
            navigate({ name: 'results', kind: 'boss', result, outcome, bossChallenge })
          }}
        />
      )
    }

    case 'results':
      return (
        <ResultsScreen
          screen={state.screen}
          course={course}
          onRetry={() => {
            if (state.screen.name !== 'results') return
            if (state.screen.kind === 'challenge') {
              navigate({ name: 'game', challengeId: state.screen.result.challengeId })
            } else {
              navigate({ name: 'boss', bossChallengeId: state.screen.result.bossChallengeId })
            }
          }}
          onContinue={() => navigate({ name: 'dashboard' })}
        />
      )

    default:
      return null
  }
}

function shellTargetToScreen(target: ShellNavTarget): { name: ShellNavTarget } {
  return { name: target }
}

function exportProgressAsJson(player: PlayerProfile) {
  const blob = new Blob([JSON.stringify(player, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'ai-arcade-academy-progress.json'
  link.click()
  URL.revokeObjectURL(url)
}

export default App
