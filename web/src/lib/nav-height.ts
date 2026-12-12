/** The height of the top navigation as the page has it (the token `--nav-h`), in px. */
export function navHeight(): number {
  const value = Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--nav-h'));
  return Number.isFinite(value) && value > 0 ? value : 64;
}
