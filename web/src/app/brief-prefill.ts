// A brief handed to the composer by another screen (the song studio's "Find creators for this
// song"). It travels in the query string, so it survives a reload and a new tab:
//
//   /brand?brief=<the brief text, URL-encoded>
//
// The composer reads it with `readBriefPrefill(searchParams)` and puts it in the text area like a
// clicked template: the text may still hold placeholders in square brackets.

export const BRIEF_PREFILL_PARAM = 'brief';

const BRIEF_MAX = 2000;

/** The composer route with the brief prefilled. */
export function briefPrefillPath(text: string): string {
  return `/brand?${BRIEF_PREFILL_PARAM}=${encodeURIComponent(text.slice(0, BRIEF_MAX))}`;
}

/** The prefilled brief of the current URL, or null. Pass the result of `useSearchParams()`. */
export function readBriefPrefill(searchParams: URLSearchParams): string | null {
  const text = searchParams.get(BRIEF_PREFILL_PARAM)?.trim() ?? '';
  return text === '' ? null : text.slice(0, BRIEF_MAX);
}
