import type { IndexItem } from '@shared/contracts';
import { compactFollowers } from '@shared/format';
import { AiMark, Avatar, EvidenceChips, FitTag, FlyIn, PlatformIcon, Surface } from '@/ui';

export interface IndexCardProps {
  item: IndexItem;
  origin?: { x: number; y: number; size: number };
  index: number;
  onOpen: (id: string) => void;
}

const WRAP_CHIPS =
  '[&>span]:h-auto [&>span]:min-h-7 [&>span]:whitespace-normal [&>span]:py-1 [&_.truncate]:overflow-visible [&_.truncate]:whitespace-normal [&_.truncate]:text-clip';

/** An index-lane item. Carries no money field and renders no euro amount. */
export function IndexCard({ item, origin, index, onOpen }: IndexCardProps) {
  const c = item.creator;
  return (
    <Surface level={1} className="flex h-full flex-col gap-3">
      <div className="flex items-start gap-3">
        <FlyIn origin={origin} delayMs={Math.min(index, 7) * 40}>
          <Avatar id={c.id} name={c.name} size="md" />
        </FlyIn>
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="flex items-center gap-2 text-h3 text-fg-1">
            <PlatformIcon platform={c.platform} size={20} />
            <button
              type="button"
              onClick={() => onOpen(c.id)}
              className="cursor-pointer truncate border-0 bg-transparent p-0 text-left text-h3 text-fg-1 hover:underline"
            >
              @{c.handle}
            </button>
          </span>
          <span className="text-body text-fg-3">
            {c.niches[0]} · {compactFollowers(c.followers)}
          </span>
        </div>
      </div>
      <FitTag level={item.fitLevel} />
      <p className="m-0 text-body text-fg-1">
        <AiMark source={item.reasonSource}>{item.reason}</AiMark>
      </p>
      {item.caveat ? <p className="m-0 text-body text-fg-3">{item.caveat}</p> : null}
      <EvidenceChips evidence={item.evidence} max={2} className={WRAP_CHIPS} />
      <p className="m-0 mt-auto text-body text-fg-2">{item.status}</p>
    </Surface>
  );
}
