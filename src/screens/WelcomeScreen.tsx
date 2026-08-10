import { useState, type FormEvent } from 'react'
import { Button, Panel } from '../components/ui'
import './WelcomeScreen.css'

export interface WelcomeScreenProps {
  onContinue: (displayName: string | null) => void
}

export function WelcomeScreen({ onContinue }: WelcomeScreenProps) {
  const [name, setName] = useState('')

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    onContinue(name.trim().length > 0 ? name.trim() : null)
  }

  return (
    <div className="welcome-screen">
      <Panel className="welcome-screen__panel">
        <p className="welcome-screen__eyebrow data-text">AI Arcade Academy</p>
        <h1>Master AI one game at a time.</h1>
        <p className="welcome-screen__lede">
          Practice the judgment calls that make AI work useful: structuring prompts, verifying
          claims, and navigating workflow decisions. No account, no email, nothing leaves your
          browser.
        </p>
        <form onSubmit={handleSubmit} className="welcome-screen__form">
          <label htmlFor="display-name" className="welcome-screen__label">
            Display name (optional)
          </label>
          <input
            id="display-name"
            className="welcome-screen__input"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Play anonymously"
            maxLength={40}
            autoComplete="off"
          />
          <Button type="submit" variant="primary">
            Enter the Academy
          </Button>
        </form>
      </Panel>
    </div>
  )
}
