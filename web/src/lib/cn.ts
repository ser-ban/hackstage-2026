import { clsx, type ClassValue } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

// The theme's own type styles and elevations, so `text-body` is merged as a size and never as a colour.
const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      'font-size': [
        {
          text: ['display', 'h1', 'h2', 'h3', 'body-lg', 'body', 'label', 'micro', 'figure-xl', 'figure-lg', 'figure-md', 'figure-sm'],
        },
      ],
      shadow: [{ shadow: ['lift-1', 'lift-2', 'lift-3'] }],
    },
  },
});

/** Class names joined, later ones winning. */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
