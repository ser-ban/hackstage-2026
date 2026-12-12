import type { IndexItem } from '@shared/contracts';
import { compactFollowers } from '@shared/format';
import { cn } from '@/lib/cn';
import { AiMark, AuthorityRing, Avatar, EvidenceChips, FitTag, FlyIn, LightCard, Meter, PlatformIcon } from '@/ui';
import { copy } from './copy';
import { bodyStep, FIT_FILL, FIT_WORD, FIT_WORD_ONLY, openFromCard, WRAP_CHIPS } from './RosterCard';

export interface IndexCardProps {
  item: IndexItem;
  origin?: { x: number; y: number; size: number };
  index: number;
  onOpen: (id: string) => void;
}

/** An index-lane item. Carries no money field and renders no euro amount. */
export function IndexCard({ item, origin, index, onOpen }: IndexCardProps) {
  const c = item.creator;
  return (
    <LightCard padding="none" onClick={openFromCard(() => onOpen(c.id))} className="group flex h-full flex-col">
      <div className="flex items-start gap-3 px-4 pt-4">
        <FlyIn origin={origin} delayMs={Math.min(index, 7) * 40}>
          <Avatar id={c.id} name={c.name} size="md" photo={false} />
        </FlyIn>
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="flex min-w-0 items-start gap-1.5 text-h3 text-fg-1">
            <PlatformIcon platform={c.platform} size={16} className="mt-0.5 shrink-0" />
            <button
              type="button"
              onClick={() => onOpen(c.id)}
              className="min-w-0 cursor-pointer rounded-[4px] [overflow-wrap:anywhere] border-0 bg-transparent p-0 text-left text-h3 text-fg-1 decoration-rule-3 underline-offset-[3px] hover:underline"
            >
              @{c.handle}
            </button>
          </span>
          <span className="text-label text-fg-3">
            {c.niches[0]} · {compactFollowers(c.followers)}
          </span>
        </div>
        <AuthorityRing value={c.authority} caption="under" hint={copy.authorityLine} className="self-center" />
      </div>
      <div className={cn('flex flex-1 flex-col gap-2.5 px-4 pb-4 pt-3.5', origin ? 'settle-item' : null)} style={origin ? bodyStep(index) : undefined}>
        <div className="flex items-center gap-3">
          <FitTag level={item.fitLevel} className={FIT_WORD_ONLY} />
          <Meter label={copy.fit} value={FIT_FILL[item.fitLevel]} tone={item.fitLevel === 'strong' ? 'match' : 'neutral'} valueText={FIT_WORD[item.fitLevel]} />
        </div>
        <p className="m-0 text-body text-fg-1">
          <AiMark source={item.reasonSource}>{item.reason}</AiMark>
        </p>
        {item.caveat ? <p className="m-0 text-label text-fg-3">{item.caveat}</p> : null}
        <EvidenceChips evidence={item.evidence} max={2} className={WRAP_CHIPS} />
      </div>
      <p className="m-0 mt-auto rounded-b-md border-t border-rule-1 bg-tint-1 px-4 py-3 text-[12px] font-[480] leading-4 text-fg-2">{item.status}</p>
    </LightCard>
  );
}
