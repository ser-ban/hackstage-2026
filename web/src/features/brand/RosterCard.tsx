import type { Offer, RosterItem } from '@shared/contracts';
import { compactFollowers } from '@shared/format';
import { AiMark, AnchorLabel, Avatar, EvidenceChips, FitTag, FlyIn, Money, PlatformIcon, StatusPill, Surface } from '@/ui';
import { copy } from './copy';

export interface RosterCardProps {
  item: RosterItem;
  origin?: { x: number; y: number; size: number };
  /** Position in the list, for the entrance stagger (capped at 8). */
  index: number;
  selected: boolean;
  onToggle: (id: string) => void;
  onOpen: (id: string) => void;
  /** This creator's offer in the campaign, once the poll returns it. */
  offer?: Offer;
  /** An offer was just sent and the poll has not returned it yet. */
  justSent?: boolean;
}

const WRAP_CHIPS =
  '[&>span]:h-auto [&>span]:min-h-7 [&>span]:whitespace-normal [&>span]:py-1 [&_.truncate]:overflow-visible [&_.truncate]:whitespace-normal [&_.truncate]:text-clip';

/** One shortlist item from the roster lane. */
export function RosterCard({ item, origin, index, selected, onToggle, onOpen, offer, justSent = false }: RosterCardProps) {
  const c = item.creator;
  return (
    <Surface level={1} selected={selected} className="flex h-full flex-col gap-3">
      <div className="flex items-start gap-3">
        <FlyIn origin={origin} delayMs={Math.min(index, 7) * 40}>
          <Avatar id={c.id} name={c.name} size="md" ring="example" />
        </FlyIn>
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <button
            type="button"
            onClick={() => onOpen(c.id)}
            className="cursor-pointer break-words border-0 bg-transparent p-0 text-left text-h3 text-fg-1 hover:underline"
          >
            {c.name}
          </button>
          <span className="flex items-center gap-2 text-body text-fg-2">
            <PlatformIcon platform={c.platform} size={20} />
            <span className="truncate">@{c.handle}</span>
          </span>
          <span className="text-body text-fg-3">
            {c.niches[0]} · {compactFollowers(c.followers)}
          </span>
        </div>
        {/* Once sent, the status pill goes to the footer: in the header it squeezed the name to one letter per line. */}
        {offer || justSent ? null : (
          <label className="-mt-2 flex min-h-11 shrink-0 cursor-pointer items-center gap-2 text-body text-fg-1">
            <input
              type="checkbox"
              checked={selected}
              onChange={() => onToggle(c.id)}
              className="h-5 w-5 shrink-0 cursor-pointer accent-[var(--match)]"
            />
            {copy.addToOffer}
          </label>
        )}
      </div>
      <FitTag level={item.fitLevel} />

      <p className="m-0 text-body text-fg-1">
        <AiMark source={item.reasonSource}>{item.reason}</AiMark>
      </p>
      {item.caveat ? <p className="m-0 text-body text-fg-3">{item.caveat}</p> : null}
      <EvidenceChips evidence={item.evidence} max={2} className={WRAP_CHIPS} />

      <p className="m-0 text-body text-fg-2">{c.manager ? copy.managedBy(c.manager.name) : copy.independent}</p>

      <div className="flex flex-col gap-1">
        {item.anchorKind === 'rate_card' ? (
          <>
            <span className="flex flex-wrap items-center gap-x-3">
              <AnchorLabel kind="rate_card" short />
              {item.inBudgetPick ? <span className="text-label text-fg-3">{copy.inBudget}</span> : null}
            </span>
            <Money cents={item.anchorCents} size="md" />
          </>
        ) : (
          <>
            <span className="flex flex-wrap items-baseline gap-x-2">
              <Money cents={item.estimate.lowCents} size="md" />
              <span className="text-body text-fg-3">{copy.rangeTo}</span>
              <Money cents={item.estimate.highCents} size="md" />
            </span>
            <span className="flex flex-wrap items-center gap-x-3">
              <AnchorLabel kind="estimate" short />
              {item.inBudgetPick ? <span className="text-label text-fg-3">{copy.inBudget}</span> : null}
            </span>
          </>
        )}
      </div>

      <div className="mt-auto flex flex-col gap-3 pt-1">
        <span className="text-label text-fg-3">{copy.example}</span>
        {offer ? (
          <StatusPill status={offer.status} awaiting={offer.awaiting} viewer="brand" className="self-start" />
        ) : justSent ? (
          <StatusPill status="sent" awaiting="manager" viewer="brand" className="self-start" />
        ) : null}
      </div>
    </Surface>
  );
}
