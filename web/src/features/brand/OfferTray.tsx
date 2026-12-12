import { ArrowRight } from 'lucide-react';
import type { RosterItem } from '@shared/contracts';
import { Avatar, Button } from '@/ui';
import { copy } from './copy';

/** The bar that floats at the foot of the list while something is ticked on the roster tab. */
export function OfferTray({ count, items = [], onSend }: { count: number; items?: RosterItem[]; onSend: () => void }) {
  return (
    <div className="pointer-events-none sticky bottom-4 z-sticky flex justify-center">
      <div className="lift-3 rise pointer-events-auto flex w-full max-w-[420px] items-center gap-3 rounded-lg py-2 pl-4 pr-2 [--lift-ring:var(--rule-3)]">
        {items.length > 0 ? (
          <span aria-hidden="true" className="flex shrink-0 items-center">
            {items.slice(0, 4).map((item, i) => (
              <span key={item.creator.id} className="pop rounded-full ring-2 ring-surface-2" style={{ marginLeft: i === 0 ? 0 : -8 }}>
                <Avatar id={item.creator.id} name={item.creator.name} size="xs" className="!text-[11px]" />
              </span>
            ))}
          </span>
        ) : null}
        <span className="min-w-0 flex-1 truncate text-h3 text-fg-1">{copy.selected(count)}</span>
        <Button size="lg" onClick={onSend} iconRight={<ArrowRight aria-hidden="true" />}>
          {copy.sendOffers}
        </Button>
      </div>
    </div>
  );
}
