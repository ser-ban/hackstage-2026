import type { IndexItem, Offer, RosterItem } from '@shared/contracts';
import { compactFollowers } from '@shared/format';
import { useCreator } from '@/lib';
import { AiMark, AnchorLabel, Avatar, ErrorState, FitTag, Money, PlatformIcon, Sheet, Skeleton, StatusPill } from '@/ui';
import { copy } from './copy';

export interface ProfileSheetProps {
  /** The shortlist item the profile was opened from; null while closed. */
  item: RosterItem | IndexItem | null;
  onClose: () => void;
  /** Roster only: the card's checkbox state. */
  selected: boolean;
  onToggle: (id: string) => void;
  offer?: Offer;
  justSent?: boolean;
}

function Body({ item, selected, onToggle, offer, justSent }: Omit<ProfileSheetProps, 'onClose' | 'item'> & { item: RosterItem | IndexItem }) {
  const c = item.creator;
  const q = useCreator(c.id);
  const p = q.data;
  const roster = 'anchorKind' in item;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center gap-4">
        <Avatar id={c.id} name={c.name} size="lg" ring={roster ? 'example' : 'none'} />
        <div className="flex min-w-0 flex-col gap-1">
          <span className="flex items-center gap-2 text-body-lg text-fg-2">
            <PlatformIcon platform={c.platform} size={20} />
            <span className="truncate">@{c.handle}</span>
          </span>
          <span className="text-body text-fg-3">
            {c.niches.join(', ')} · {compactFollowers(c.followers)}
          </span>
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <FitTag level={item.fitLevel} />
        <p className="m-0 text-body-lg text-fg-1">
          <AiMark source={item.reasonSource}>{item.reason}</AiMark>
        </p>
        {item.caveat ? <p className="m-0 text-body text-fg-3">{item.caveat}</p> : null}
      </div>

      {q.isError ? (
        <ErrorState title={copy.profileError} onRetry={() => void q.refetch()} />
      ) : p === undefined ? (
        <div aria-busy="true" className="flex flex-col gap-3">
          <Skeleton lines={3} />
          <Skeleton lines={2} />
        </div>
      ) : (
        <div className="flex flex-col gap-3 text-body text-fg-2">
          <p className="m-0">
            {p.city ? `${p.city} · ` : ''}
            {compactFollowers(p.followers)} · {copy.engagement(p.engagementPct)}
          </p>
          <p className="m-0">{p.manager ? copy.managedBy(p.manager.name) : copy.independent}</p>
          {p.bio ? <p className="m-0 text-fg-1">{p.bio}</p> : null}
          {p.recentCaptions.length > 0 ? (
            <ul className="m-0 flex list-none flex-col gap-2 p-0">
              {p.recentCaptions.map((cap, i) => (
                <li key={i} className="border-l-2 border-rule-3 pl-3 text-fg-2">
                  {`“${cap}”`}
                </li>
              ))}
            </ul>
          ) : null}
          {!roster ? <p className="m-0 text-fg-1">{item.status}</p> : null}
        </div>
      )}

      {roster ? (
        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-1">
            <AnchorLabel kind={item.anchorKind} />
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
          <span className="text-label text-fg-3">{copy.example}</span>
          {offer ? (
            <StatusPill status={offer.status} awaiting={offer.awaiting} viewer="brand" />
          ) : justSent ? (
            <StatusPill status="sent" awaiting="manager" viewer="brand" />
          ) : (
            <label className="flex min-h-11 cursor-pointer items-center gap-3 text-body text-fg-1">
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
      ) : null}
    </div>
  );
}

/** The profile drawer: one instance, opened from a card's name. */
export function ProfileSheet({ item, onClose, ...rest }: ProfileSheetProps) {
  return (
    <Sheet open={item !== null} onOpenChange={(o) => !o && onClose()} title={item?.creator.name ?? ''}>
      {item ? <Body item={item} {...rest} /> : null}
    </Sheet>
  );
}
