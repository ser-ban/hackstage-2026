import { compactFollowers } from '@shared/format';
import { cn } from '@/lib/cn';
import { AuthorityRing, Avatar, Button, Overline, Surface } from '@/ui';
import { copy } from './copy';
import type { Fifty, FiftySide } from './fifty';

export interface FiftyStripProps {
  fifty: Fifty;
  /** `row`: the strip above the cards. `stack`: the same in the side column, for a short window. */
  layout: 'row' | 'stack';
  /** Ticks the set of cheaper creators. Absent: the button is not shown (they already have offers). */
  onPick?: () => void;
  className?: string;
}

// At most this many small circles are drawn; the sentence beside them carries the full count.
const DRAWN = 8;

/** One large circle, or K small ones overlapping: the picture of the two ways to spend the budget. */
function Circles({ side, big, small }: { side: FiftySide; big: number; small: number }) {
  if (side.items.length === 1) {
    const { creator } = side.items[0];
    return <Avatar id={creator.id} name={creator.name} size={big} className="shrink-0" />;
  }
  return (
    <span aria-hidden="true" className="flex shrink-0 items-center" style={{ height: big }}>
      {side.items.slice(0, DRAWN).map((item, i) => (
        <span key={item.creator.id} className="inline-flex rounded-full shadow-[0_0_0_2px_var(--surface-1)]" style={{ marginLeft: i === 0 ? 0 : -Math.round(small * 0.34) }}>
          <Avatar id={item.creator.id} name={item.creator.name} size={small} />
        </span>
      ))}
    </span>
  );
}

function Half({ side, sentence, big, small, layout }: { side: FiftySide; sentence: string; big: number; small: number; layout: 'row' | 'stack' }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <Circles side={side} big={big} small={small} />
      <p className={cn('m-0 min-w-0 flex-1 text-fg-1', layout === 'row' ? 'text-body' : 'text-label')}>{sentence}</p>
      {/* The side's Authority: one profile's value, or the mean of the set. */}
      <AuthorityRing value={side.authority} hint={copy.authorityLine} />
    </div>
  );
}

/**
 * "50 for the price of one": what the brief's budget books, one way or the other. On the left the
 * most expensive shortlisted creator the budget still pays for; on the right the largest set of
 * cheaper ones it pays for, fee included. Each side carries its followers and its Authority, and
 * the line under them says what that score means.
 */
export function FiftyStrip({ fifty, layout, onPick, className }: FiftyStripProps) {
  const { one, many } = fifty;
  const row = layout === 'row';
  const k = many.items.length;
  const first = <Half side={one} sentence={copy.fiftyOne(one.items[0].creator.name, compactFollowers(one.followers))} big={row ? 56 : 40} small={row ? 28 : 20} layout={layout} />;
  const second = <Half side={many} sentence={copy.fiftyMany(k, compactFollowers(many.followers))} big={row ? 56 : 40} small={row ? 28 : 20} layout={layout} />;
  const pick = onPick ? (
    <Button variant="ghost" size="sm" onClick={onPick} className={row ? 'shrink-0' : 'w-full'}>
      {copy.fiftyPick(k)}
    </Button>
  ) : null;
  const foot = <p className="m-0 text-[12px] font-[420] leading-4 text-fg-3">{copy.authorityLine}</p>;
  return (
    <Surface as="section" level={1} padding="none" aria-label={copy.fiftyTitle} data-fifty={layout} className={cn('rise flex flex-col', row ? 'gap-3.5 px-5 pb-4 pt-4' : 'gap-3 px-4 pb-4 pt-3.5', className)}>
      <Overline as="h3">{copy.fiftyTitle}</Overline>
      {row ? (
        <>
          <div className="grid items-center gap-x-6 gap-y-3 md:grid-cols-[minmax(0,1fr)_1px_minmax(0,1fr)]">
            {first}
            <span aria-hidden="true" className="hidden h-10 w-px bg-rule-2 md:block" />
            {second}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t border-rule-1 pt-3">
            {foot}
            {pick}
          </div>
        </>
      ) : (
        <>
          {first}
          <span aria-hidden="true" className="h-px bg-rule-1" />
          {second}
          {pick}
          {foot}
        </>
      )}
    </Surface>
  );
}
