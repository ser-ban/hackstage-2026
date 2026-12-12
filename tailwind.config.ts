import { fileURLToPath } from 'node:url';
import type { Config } from 'tailwindcss';

const here = (p: string) => fileURLToPath(new URL(p, import.meta.url));
const v = (name: string) => `var(--${name})`;

// Tokens: docs/07-design.md section 2. The palette replaces Tailwind's defaults on purpose.
export default {
  content: [here('./web/index.html'), here('./web/src/**/*.{ts,tsx}')],
  theme: {
    screens: { sm: '560px', md: '860px', lg: '1150px', xl: '1440px' },
    colors: {
      transparent: 'transparent',
      current: 'currentColor',
      black: '#000000',
      white: '#ffffff',
      surface: { 0: v('surface-0'), 1: v('surface-1'), 2: v('surface-2'), 3: v('surface-3') },
      fg: { 1: v('fg-1'), 2: v('fg-2'), 3: v('fg-3'), 4: v('fg-4') },
      rule: { 1: v('rule-1'), 2: v('rule-2'), 3: v('rule-3') },
      focus: v('focus'),
      scrim: v('scrim'),
      match: { DEFAULT: v('match'), fg: v('match-fg'), wash: v('match-wash'), rule: v('match-rule') },
      money: { DEFAULT: v('money'), wash: v('money-wash'), rule: v('money-rule') },
      state: { ok: v('state-ok'), 'ok-wash': v('state-ok-wash'), no: v('state-no'), 'no-wash': v('state-no-wash') },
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
    fontSize: {
      display: ['56px', { lineHeight: '56px', letterSpacing: '-0.03em', fontWeight: '640' }],
      h1: ['36px', { lineHeight: '40px', letterSpacing: '-0.025em', fontWeight: '600' }],
      h2: ['24px', { lineHeight: '30px', letterSpacing: '-0.015em', fontWeight: '600' }],
      h3: ['19px', { lineHeight: '26px', letterSpacing: '-0.01em', fontWeight: '600' }],
      'body-lg': ['18px', { lineHeight: '28px', letterSpacing: '0', fontWeight: '420' }],
      body: ['16px', { lineHeight: '24px', letterSpacing: '0', fontWeight: '420' }],
      label: ['14px', { lineHeight: '20px', letterSpacing: '0.005em', fontWeight: '520' }],
      micro: ['12px', { lineHeight: '16px', letterSpacing: '0.05em', fontWeight: '600' }],
      'figure-xl': ['44px', { lineHeight: '48px', letterSpacing: '-0.02em', fontWeight: '580' }],
      'figure-lg': ['28px', { lineHeight: '34px', letterSpacing: '-0.02em', fontWeight: '580' }],
      'figure-md': ['20px', { lineHeight: '26px', letterSpacing: '-0.01em', fontWeight: '580' }],
      'figure-sm': ['16px', { lineHeight: '24px', letterSpacing: '0', fontWeight: '560' }],
    },
    extend: {
      transitionTimingFunction: { stage: v('ease-stage') },
      transitionDuration: { press: v('dur-press'), move: v('dur-move'), travel: v('dur-travel') },
      zIndex: { sticky: '10', fly: '20', scrim: '40', sheet: '50', dialog: '60', toast: '70' },
      boxShadow: { 'lift-1': v('lift-1-shadow'), 'lift-2': v('lift-2-shadow'), 'lift-3': v('lift-3-shadow') },
      maxWidth: { narrow: '720px', content: '1216px', paper: '794px' },
      // PageShell columns: the content width plus the two outer margins (16 px, 32 px from 860 wide).
      width: { 'col-narrow': 'min(100%, 784px)', 'col-content': 'min(100%, 1280px)' },
    },
  },
  plugins: [],
} satisfies Config;
