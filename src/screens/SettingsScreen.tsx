import { useState } from 'react'
import type { PlayerProfile, PlayerSettings, Provider } from '../domain'
import { getAllProviders } from '../content/registry'
import { previewProviders } from '../content/previewProviders'
import { Button, Panel } from '../components/ui'
import './SettingsScreen.css'

export interface SettingsScreenProps {
  profile: PlayerProfile
  onUpdateSettings: (patch: Partial<PlayerSettings>) => void
  onSwitchProvider: (providerId: string) => void
  onResetProgress: () => void
  onExportProgress: () => void
  onBack: () => void
}

export function SettingsScreen({
  profile,
  onUpdateSettings,
  onSwitchProvider,
  onResetProgress,
  onExportProgress,
  onBack,
}: SettingsScreenProps) {
  const [confirmingReset, setConfirmingReset] = useState(false)
  const availableProviders: Provider[] = [...getAllProviders(), ...previewProviders]

  return (
    <div className="settings-screen">
      <div className="settings-screen__header">
        <h1>Settings</h1>
        <Button variant="ghost" onClick={onBack}>
          Back to dashboard
        </Button>
      </div>

      <Panel className="settings-screen__section">
        <h2>Accessibility</h2>
        <label className="settings-screen__toggle">
          <input
            type="checkbox"
            checked={profile.settings.untimedMode}
            onChange={(e) => onUpdateSettings({ untimedMode: e.target.checked })}
          />
          Untimed mode. No scoring penalty, no separate leaderboard.
        </label>
        <label className="settings-screen__toggle">
          <input
            type="checkbox"
            checked={profile.settings.reducedMotion}
            onChange={(e) => onUpdateSettings({ reducedMotion: e.target.checked })}
          />
          Reduce motion (overrides system setting when on)
        </label>
        <label className="settings-screen__toggle">
          <input
            type="checkbox"
            checked={profile.settings.highContrast}
            onChange={(e) => onUpdateSettings({ highContrast: e.target.checked })}
          />
          High contrast
        </label>
        <label className="settings-screen__toggle">
          <input
            type="checkbox"
            checked={profile.settings.muted}
            onChange={(e) => onUpdateSettings({ muted: e.target.checked })}
          />
          Mute sound
        </label>
      </Panel>

      <Panel className="settings-screen__section">
        <h2>Provider</h2>
        <div className="settings-screen__provider-list">
          {availableProviders.map((provider) => (
            <Button
              key={provider.id}
              variant={provider.id === profile.providerId ? 'primary' : 'secondary'}
              disabled={provider.status !== 'available'}
              onClick={() => onSwitchProvider(provider.id)}
            >
              {provider.name}
            </Button>
          ))}
        </div>
      </Panel>

      <Panel className="settings-screen__section">
        <h2>Your data</h2>
        <p className="settings-screen__note">
          Everything is stored locally in this browser. Nothing is sent anywhere.
        </p>
        <div className="settings-screen__data-actions">
          <Button variant="secondary" onClick={onExportProgress}>
            Export progress as JSON
          </Button>
          {confirmingReset ? (
            <div className="settings-screen__confirm">
              <span>This permanently erases all local progress. Are you sure?</span>
              <Button variant="primary" onClick={onResetProgress}>
                Confirm reset
              </Button>
              <Button variant="ghost" onClick={() => setConfirmingReset(false)}>
                Cancel
              </Button>
            </div>
          ) : (
            <Button variant="secondary" onClick={() => setConfirmingReset(true)}>
              Reset progress
            </Button>
          )}
        </div>
      </Panel>
    </div>
  )
}
