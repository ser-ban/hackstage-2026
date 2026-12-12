import type { RosterItem } from '@shared/contracts';
import { compactFollowers } from '@shared/format';
import { cn } from '@/lib/cn';
import { AiMark, AnchorLabel, Avatar, EvidenceChips, FitTag, FlyIn, Money, PlatformIcon, Surface } from '@/ui';
import { copy } from './copy';

export interface RosterCardProps {
  item: RosterItem;
  origin?: { x: number; y: number; size: number };
  /** Position in the list, for the entrance stagger (capped at 8). */
  index: number;
  selected: boolean;
  onToggle: (id: string) => void;
}

/** One shortlist item from the roster lane. */
export function RosterCard({ item, origin, index, selected, onToggle }: RosterCardProps) {
  const c = item.creator;
  return (
    <Surface level={1} selected={selected} className="flex h-full flex-col gap-3">
      <div className="flex items-start gap-3">
        <FlyIn origin={origin} delayMs={Math.min(index, 7) * 40}>
          <Avatar id={c.id} name={c.name} size="lg" ring="example" />
        </FlyIn>
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="truncate text-h3 text-fg-1">{c.name}</span>
          <span className="flex items-center gap-2 text-body text-fg-2">
            <PlatformIcon platform={c.platform} size={20} />
            <span className="truncate">@{c.handle}</span>
          </span>
          <span className="text-body text-fg-3">
            {c.niches[0]} · {compactFollowers(c.followers)}
          </span>
        </div>
        <FitTag level={item.fitLevel} />
      </div>

      <p className="m-0 text-body text-fg-1">
        <AiMark source={item.reasonSource}>{item.reason}</AiMark>
      </p>
      {item.caveat ? <p className="m-0 text-body text-fg-3">{item.caveat}</p> : null}
      <EvidenceChips evidence={item.evidence} max={2} />

      <p className="m-0 text-body text-fg-2">{c.manager ? copy.managedBy(c.manager.name) : copy.independent}</p>

      <div className="flex flex-col gap-1">
        <AnchorLabel kind={item.anchorKind} short />
        {item.anchorKind === 'rate_card' ? (
          <Money cents={item.anchorCents} size="md" />
        ) : (
          <span className="flex flex-wrap items-baseline gap-x-2">
            <Money cents={item.estimate.lowCents} size="md" />
            <span className="text-body text-fg-3">{copy.rangeTo}</span>
            <Money cents={item.estimate.highCents} size="md" />
          </span>
        )}
      </div>

      <div className="mt-auto flex flex-col gap-3 pt-1">
        <span className="text-label text-fg-3">{copy.example}</span>
        <label className={cn('flex min-h-11 cursor-pointer items-center gap-3 text-body text-fg-1')}>
          <input
            type="checkbox"
            checked={selected}
            onChange={() => onToggle(c.id)}
            className="h-5 w-5 shrink-0 cursor-pointer accent-[var(--match)]"
          />
          {copy.addToOffer}
        </label>
      </div>
    </Surface>
  );
}
