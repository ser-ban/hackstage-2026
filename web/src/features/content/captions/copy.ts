// Copy for the captions of a preview clip (docs/15-content-addon.md, "Captions on preview clips").
import type { CaptionPreset } from '@shared/contracts';

export const captionCopy = {
  /** The visible label and the accessible name of the switch on the player. */
  toggle: 'Captions',
  matched: (name: string, summary: string) => `Caption style matched to ${name}'s posts: ${summary}.`,
  preset: (preset: CaptionPreset) => `Caption style: ${preset}.`,
  heuristic: 'Worked out by fixed rules from the bio and recent captions. No trained model.',
} as const;
