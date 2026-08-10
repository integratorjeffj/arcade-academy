import type { Provider } from '../domain'
import { getAllProviders } from '../content/registry'
import { previewProviders } from '../content/previewProviders'
import { Button, Panel } from '../components/ui'
import './ProviderSelectScreen.css'

export interface ProviderSelectScreenProps {
  onSelect: (providerId: string) => void
}

const DISPLAY_ORDER = ['general', 'chatgpt', 'claude', 'gemini']

export function ProviderSelectScreen({ onSelect }: ProviderSelectScreenProps) {
  const providers: Provider[] = [...getAllProviders(), ...previewProviders].sort(
    (a, b) => DISPLAY_ORDER.indexOf(a.id) - DISPLAY_ORDER.indexOf(b.id),
  )

  return (
    <div className="provider-select">
      <h1>Choose your path</h1>
      <p className="provider-select__lede">
        Pick which AI assistant's curriculum you want to practice. You can switch later from
        Settings.
      </p>
      <div className="provider-select__grid">
        {providers.map((provider) => {
          const available = provider.status === 'available'
          return (
            <Panel
              key={provider.id}
              variant="raised"
              className={`provider-card${available ? '' : ' provider-card--locked'}`}
            >
              <h2>{provider.name}</h2>
              <p className="provider-card__tagline">{provider.tagline}</p>
              {available ? (
                <Button variant="primary" onClick={() => onSelect(provider.id)}>
                  Start with {provider.name}
                </Button>
              ) : (
                <p className="provider-card__status">Preview: curriculum in development.</p>
              )}
            </Panel>
          )
        })}
      </div>
    </div>
  )
}
