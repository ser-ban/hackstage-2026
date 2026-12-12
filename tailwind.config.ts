import { fileURLToPath } from 'node:url';
import type { Config } from 'tailwindcss';
import plugin from 'tailwindcss/plugin';

const here = (p: string) => fileURLToPath(new URL(p, import.meta.url));
const v = (name: string) => `var(--${name})`;

// Tokens: docs/17-design-v2.md (second pass) over docs/07-design.md section 2. Key names are the
// ones of the first pass; the values changed. The palette replaces Tailwind's defaults on purpose.
export default {
  content: [here('./web/index.html'), here('./web/src/**/*.{ts,tsx}')],
  theme: {
    screens: { sm: '560px', md: '860px', lg: '980px', xl: '1440px' },
    colors: {
      transparent: 'transparent',
      current: 'currentColor',
      black: '#000000',
      white: '#ffffff',
      surface: { 0: v('surface-0'), 1: v('surface-1'), 2: v('surface-2'), 3: v('surface-3') },
      fg: { 1: v('fg-1'), 2: v('fg-2'), 3: v('fg-3'), 4: v('fg-4') },
      rule: { 1: v('rule-1'), 2: v('rule-2'), 3: v('rule-3') },
      // Translucent white fills: the hover and pressed steps on any surface.
      tint: { 1: v('tint-1'), 2: v('tint-2'), 3: v('tint-3') },
      focus: v('focus'),
      scrim: v('scrim'),
      match: { DEFAULT: v('match'), fg: v('match-fg'), wash: v('match-wash'), rule: v('match-rule') },
      money: { DEFAULT: v('money'), wash: v('money-wash'), rule: v('money-rule') },
      state: {
        ok: v('state-ok'),
        'ok-wash': v('state-ok-wash'),
        'ok-rule': v('state-ok-rule'),
        no: v('state-no'),
        'no-wash': v('state-no-wash'),
        'no-rule': v('state-no-rule'),
      },
      doc: {
        DEFAULT: v('doc'),
        fg: v('doc-fg'),
        fg2: v('doc-fg-2'),
        rule: v('doc-rule'),
        band: v('doc-band'),
        money: v('doc-money'),
      },
    },
    borderRadius: {
      none: '0',
      sm: v('radius-sm'),
      md: v('radius-md'),
      lg: v('radius-lg'),
      full: v('radius-full'),
      doc: v('radius-doc'),
    },
    fontFamily: {
      sans: ['"Mona Sans Variable"', 'system-ui', 'sans-serif'],
    },
    // docs/19-frontend-reference.md: heavy capital titles, light text, one family.
    fontSize: {
      display: ['clamp(44px, 6.75vw, 97px)', { lineHeight: '0.88', letterSpacing: '-0.015em', fontWeight: '800' }],
      h1: ['30px', { lineHeight: '30px', letterSpacing: '-0.01em', fontWeight: '800' }],
      h2: ['16px', { lineHeight: '20px', letterSpacing: '0.01em', fontWeight: '750' }],
      h3: ['15px', { lineHeight: '20px', letterSpacing: '0', fontWeight: '650' }],
      'body-lg': ['18px', { lineHeight: '27px', letterSpacing: '0.02em', fontWeight: '300' }],
      body: ['15px', { lineHeight: '22px', letterSpacing: '0', fontWeight: '350' }],
      label: ['13px', { lineHeight: '18px', letterSpacing: '0', fontWeight: '400' }],
      micro: ['11px', { lineHeight: '14px', letterSpacing: '0.1em', fontWeight: '750' }],
      'figure-xl': ['38px', { lineHeight: '38px', letterSpacing: '-0.02em', fontWeight: '800' }],
      'figure-lg': ['22px', { lineHeight: '26px', letterSpacing: '-0.01em', fontWeight: '750' }],
      'figure-md': ['15px', { lineHeight: '20px', letterSpacing: '0', fontWeight: '700' }],
      'figure-sm': ['13px', { lineHeight: '18px', letterSpacing: '0', fontWeight: '650' }],
    },
    extend: {
      transitionTimingFunction: { stage: v('ease-stage') },
      transitionDuration: { press: v('dur-press'), move: v('dur-move'), travel: v('dur-travel') },
      zIndex: { sticky: '10', fly: '20', grain: '30', scrim: '40', sheet: '50', dialog: '60', toast: '70' },
      boxShadow: {
        'lift-1': v('lift-1-shadow'),
        'lift-2': v('lift-2-shadow'),
        'lift-3': v('lift-3-shadow'),
      },
      maxWidth: { narrow: '720px', content: '1120px', paper: '794px' },
      // PageShell columns: the content width plus the two outer margins (16 px, 32 px from 860 wide).
      width: { 'col-narrow': 'min(100%, 784px)', 'col-content': 'min(100%, 1184px)' },
    },
  },
  plugins: [
    // The type styles carry their width axis and their figure rules, so `text-h1` or
    // `text-figure-md` is the whole style. Variants work (`md:text-display`).
    plugin(({ addUtilities }) => {
      const figure = { 'font-variant-numeric': 'lining-nums' };
      const caps = { 'text-transform': 'uppercase' };
      addUtilities({
        '.text-display': { ...caps, 'text-wrap': 'balance' },
        '.text-h1': caps,
        '.text-h2': caps,
        '.text-micro': caps,
        '.text-figure-xl': figure,
        '.text-figure-lg': figure,
        '.text-figure-md': figure,
        '.text-figure-sm': figure,
      });
    }),
  ],
} satisfies Config;
