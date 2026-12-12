/** The height of the top navigation as the page has it (the token `--nav-h`), in px. */
export function navHeight(): number {
  const value = Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--nav-h'));
  return Number.isFinite(value) && value > 0 ? value : 64;
}

/** Where the visible page starts: the foot of the step rail when the page has one, else the foot of the bar. In px. */
export function pageTop(): number {
  const rail = document.querySelector('[data-step-rail]');
  return rail ? rail.getBoundingClientRect().bottom : navHeight();
}
