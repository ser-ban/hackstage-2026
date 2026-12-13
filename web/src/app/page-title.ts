import { APP_NAME } from '@shared/constants';

/** Screen names by route, most specific first. One list, so every route has a title. */
const SCREENS: ReadonlyArray<readonly [RegExp, string]> = [
  [/^\/$/, ''],
  [/^\/brand\/?$/, 'Brief'],
  [/^\/brand\/c\/[^/]+\/summary\/?$/, 'Booking summary'],
  [/^\/brand\/c\/[^/]+\/?$/, 'Shortlist and offers'],
  [/^\/inbox\/o\/[^/]+\/?$/, 'Offer'],
  [/^\/inbox\/?$/, 'Inbox'],
  [/^\/deal\/[^/]+\/content\/?$/, 'Content plan'],
  [/^\/studio\/?$/, 'AI studio'],
  [/^\/creator\/?$/, 'Creator'],
  [/^\/film\/?$/, 'Film'],
  [/^\/ops\/?$/, 'Ops'],
  [/^\/lab\/matchfield\/?$/, 'Match field lab'],
  [/^\/lab\/ui\/?$/, 'Primitives'],
];

/** The document title of a route: the product name, then the screen name. */
export function pageTitle(pathname: string): string {
  const hit = SCREENS.find(([pattern]) => pattern.test(pathname));
  const screen = hit ? hit[1] : 'Page not found';
  return screen === '' ? APP_NAME : `${APP_NAME} · ${screen}`;
}
