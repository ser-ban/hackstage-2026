# Fonts in this folder

Instrument Sans, variable weight 400 to 700, upright, in two files as Google Fonts serves them:
`instrument-sans-latin.woff2` and `instrument-sans-latin-ext.woff2` (the second carries ă, ș, ț).

- Source: Google Fonts, https://fonts.google.com/specimen/Instrument+Sans (files fetched from
  fonts.gstatic.com on Sat 12 Dec 2026, version v4). Not modified.
- Licence: SIL Open Font License 1.1, https://openfontlicense.org. Copyright the Instrument Sans
  Project Authors.
- Loaded by the two `@font-face` rules at the top of `web/src/styles/tokens.css`; the one name the
  rest of the code uses is the token `--font-sans`.

To do before this reaches `main` (lead): either keep these files and add the full licence text
beside them, or replace them with the package `@fontsource-variable/instrument-sans` (the way the
previous typeface was loaded), and list the font in the submission's third-party list.
