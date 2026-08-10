import type { Provider } from '../domain'

/**
 * Claude and Gemini are preview stubs in v0.1: a card on the provider
 * selection screen and nothing else. They are deliberately not registered
 * as full content packs since they have no course to validate.
 */
export const previewProviders: Provider[] = [
  {
    id: 'claude',
    name: 'Claude',
    status: 'preview',
    tagline: 'Curriculum in development.',
    badgeIds: ['claude-explorer'],
  },
  {
    id: 'gemini',
    name: 'Gemini',
    status: 'preview',
    tagline: 'Curriculum in development.',
    badgeIds: ['gemini-explorer'],
  },
]
