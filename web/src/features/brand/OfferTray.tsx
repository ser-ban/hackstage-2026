import { Button, Surface } from '@/ui';
import { copy } from './copy';

/** Sticky bar at the bottom while something is ticked on the roster tab. */
export function OfferTray({ count, onSend }: { count: number; onSend: () => void }) {
  return (
    <div className="sticky bottom-4 z-sticky">
      <Surface level={3} padding="sm" className="flex items-center justify-between gap-4 px-5">
        <span className="text-body-lg text-fg-1">{copy.selected(count)}</span>
        <Button size="lg" onClick={onSend}>
          {copy.sendOffers}
        </Button>
      </Surface>
    </div>
  );
}
