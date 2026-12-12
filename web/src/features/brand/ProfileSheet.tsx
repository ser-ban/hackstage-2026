import { useState } from 'react';
import { Activity, MapPin, Users } from 'lucide-react';
import type { IndexItem, Offer, RosterItem } from '@shared/contracts';
import { compactFollowers } from '@shared/format';
import { useCreator } from '@/lib';
import { AiMark, AnchorLabel, AuthorityRing, Avatar, Chip, ErrorState, EvidenceChips, FitTag, Meter, Money, Overline, PlatformIcon, Sheet, Skeleton, Stagger, StatusPill } from '@/ui';
import { copy } from './copy';
import { CHECKBOX, FIT_FILL, FIT_WORD, FIT_WORD_ONLY, Tick, WRAP_CHIPS } from './RosterCard';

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

type BodyProps = Omit<ProfileSheetProps, 'onClose' | 'item'> & { item: RosterItem | IndexItem };

function Body({ item }: BodyProps) {
  const c = item.creator;
  const q = useCreator(c.id);
  const p = q.data;
  const roster = 'anchorKind' in item;

  return (
    <Stagger className="flex flex-col gap-5 [&_[data-ai]>span:first-child]:text-[11px]">
      <div className="flex items-center gap-3.5 pb-1 pl-0.5 pt-0.5">
        <Avatar id={c.id} name={c.name} size="lg" ring={roster ? 'example' : 'none'} photo={roster} />
        <div className="flex min-w-0 flex-col gap-0.5">
          <span className="flex min-w-0 items-start gap-1.5 text-h3 text-fg-1">
            <PlatformIcon platform={c.platform} size={16} className="mt-0.5 shrink-0" />
            <span className="min-w-0 [overflow-wrap:anywhere]">@{c.handle}</span>
          </span>
          <span className="text-label text-fg-3">
            {c.niches.join(', ')} · {compactFollowers(c.followers)}
          </span>
          {roster ? <span className="text-[12px] font-[420] leading-4 text-fg-3">{copy.example}</span> : null}
        </div>
      </div>

      <div className="flex items-center gap-3.5">
        <AuthorityRing value={c.authority} size="lg" />
        <div className="flex min-w-0 flex-col gap-0.5">
          <span aria-hidden="true" className="text-h3 text-fg-1">
            {copy.authority}
          </span>
          <p className="m-0 text-label text-fg-3">{copy.authorityLine}</p>
        </div>
      </div>

      <section className="flex flex-col gap-2.5">
        <Overline rule>{copy.whyFits}</Overline>
        <div className="flex items-center gap-3">
          <FitTag level={item.fitLevel} className={FIT_WORD_ONLY} />
          <Meter label={copy.fit} value={FIT_FILL[item.fitLevel]} tone={item.fitLevel === 'strong' ? 'match' : 'neutral'} valueText={FIT_WORD[item.fitLevel]} />
        </div>
        <p className="m-0 text-body-lg text-fg-1">
          <AiMark source={item.reasonSource}>{item.reason}</AiMark>
        </p>
        {item.caveat ? <p className="m-0 text-label text-fg-3">{item.caveat}</p> : null}
        <EvidenceChips evidence={item.evidence} className={WRAP_CHIPS} />
      </section>

      <div aria-hidden="true" className="rule-fade" />

      {q.isError ? (
        <ErrorState title={copy.profileError} onRetry={() => void q.refetch()} />
      ) : p === undefined ? (
        <div aria-busy="true" className="flex flex-col gap-4">
          <div className="flex gap-1.5">
            <Skeleton width={72} height={24} />
            <Skeleton width={56} height={24} />
            <Skeleton width={124} height={24} />
          </div>
          <Skeleton lines={3} />
          <Skeleton lines={2} />
        </div>
      ) : (
        <Stagger solid className="flex flex-col gap-3.5">
          <p className="m-0 flex flex-wrap items-center gap-1.5">
            {p.city ? <Chip icon={<MapPin aria-hidden="true" />}>{p.city}</Chip> : null}
            <Chip icon={<Users aria-hidden="true" />}>{compactFollowers(p.followers)}</Chip>
            <Chip icon={<Activity aria-hidden="true" />}>{copy.engagement(p.engagementPct)}</Chip>
          </p>
          <p className="m-0 text-label text-fg-2">{p.manager ? copy.managedBy(p.manager.name) : copy.independent}</p>
          {p.bio ? <p className="m-0 text-body text-fg-1">{p.bio}</p> : null}
          {p.recentCaptions.length > 0 ? (
            <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
              {p.recentCaptions.map((cap, i) => (
                <li key={i} className="relative pl-3.5 text-body text-fg-2">
                  <span aria-hidden="true" className="absolute inset-y-0.5 left-0 w-[2px] rounded-full bg-gradient-to-b from-rule-3 to-rule-1" />
                  {`“${cap}”`}
                </li>
              ))}
            </ul>
          ) : null}
          {!roster ? <p className="m-0 text-label text-fg-1">{item.status}</p> : null}
        </Stagger>
      )}
    </Stagger>
  );
}

/** The foot bar of a roster profile: the rate on the left, the checkbox or the offer's status on the right. */
function Foot({ item, selected, onToggle, offer, justSent }: Omit<BodyProps, 'item'> & { item: RosterItem }) {
  const c = item.creator;
  return (
    <div className="flex items-center justify-between gap-4">
      <div className="flex min-w-0 flex-col gap-0.5">
        <AnchorLabel kind={item.anchorKind} className="text-[12px] leading-4" />
        {item.anchorKind === 'rate_card' ? (
          <Money cents={item.anchorCents} size="lg" />
        ) : (
          <span className="flex flex-wrap items-baseline gap-x-1.5">
            <Money cents={item.estimate.lowCents} size="lg" />
            <span className="text-label text-fg-3">{copy.rangeTo}</span>
            <Money cents={item.estimate.highCents} size="lg" />
          </span>
        )}
      </div>
      {offer ? (
        <StatusPill status={offer.status} awaiting={offer.awaiting} viewer="brand" counterpart={c.manager ? 'manager' : 'creator'} />
      ) : justSent ? (
        <StatusPill status="sent" awaiting="manager" viewer="brand" counterpart={c.manager ? 'manager' : 'creator'} />
      ) : (
        <label className="btn-ghost press hit-44 flex h-8 shrink-0 cursor-pointer items-center gap-2 rounded-md px-3 text-[13px] font-[560] leading-[18px] text-fg-1 has-[:checked]:text-match-fg has-[:checked]:shadow-[inset_0_0_0_1px_var(--match-rule)] has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-focus">
          <span className="relative inline-flex">
            <input type="checkbox" checked={selected} onChange={() => onToggle(c.id)} className={`${CHECKBOX} outline-none`} />
            <Tick />
          </span>
          {copy.addToOffer}
        </label>
      )}
    </div>
  );
}

/** The profile drawer: one instance, opened from a card's name. */
export function ProfileSheet({ item, onClose, ...rest }: ProfileSheetProps) {
  // While the sheet slides out the page has already cleared the item: keep showing the last one.
  const [last, setLast] = useState(item);
  if (item !== null && item !== last) setLast(item);
  const shown = item ?? last;
  return (
    <Sheet
      open={item !== null}
      onOpenChange={(o) => !o && onClose()}
      title={shown?.creator.name ?? ''}
      footer={shown !== null && 'anchorKind' in shown ? <Foot item={shown} {...rest} /> : undefined}
    >
      {shown ? <Body key={shown.creator.id} item={shown} {...rest} /> : null}
    </Sheet>
  );
}
