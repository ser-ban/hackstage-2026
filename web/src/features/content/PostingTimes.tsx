import { Info } from 'lucide-react';
import { cn } from '@/lib';
import { usePostingTimes } from '@/lib/posting-hooks';
import { AiMark, ErrorState, Overline, Skeleton, Surface } from '@/ui';
import { postingCopy as copy } from './copy';

const PLATFORM_NAME = { tiktok: 'TikTok', instagram: 'Instagram', youtube: 'YouTube' } as const;

export interface PostingTimesProps {
  /** An accepted offer: the content this suggestion is for. */
  offerId: string;
  /** Without the panel around it: for a place that is already a panel. */
  bare?: boolean;
  className?: string;
}

/**
 * "When to post": up to three windows of a week for the agreed content, each with its reason, and
 * the line that says where the suggestion comes from. A reason the model wrote carries the AI
 * mark; a general rule of thumb does not. Nothing here is a measurement, and the note says so.
 * An offer that is not accepted yet has no suggestion: nothing is rendered.
 */
export function PostingTimes({ offerId, bare = false, className }: PostingTimesProps) {
  const query = usePostingTimes(offerId);
  const data = query.data;
  if (data === undefined && query.isError && (query.error.status === 409 || query.error.status === 404)) return null;

  const head = (
    <div className="flex items-baseline justify-between gap-3">
      <Overline as="h3">{copy.title}</Overline>
      <span className="text-[12px] font-[500] leading-4 text-fg-3">{copy.zone}</span>
    </div>
  );
  const body =
    data === undefined ? (
      query.isError ? (
        <ErrorState compact title={copy.error} onRetry={() => void query.refetch()} />
      ) : (
        <div aria-busy="true" className="flex flex-col gap-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} lines={2} />
          ))}
        </div>
      )
    ) : (
      <>
        <ol className="m-0 flex list-none flex-col divide-y divide-rule-1 p-0">
          {data.windows.map((window) => (
            <li key={`${window.day}-${window.from}`} className="grid gap-x-5 gap-y-1 py-2.5 first:pt-0 last:pb-0 sm:grid-cols-[132px_minmax(0,1fr)]" data-window={window.day}>
              <span className="flex flex-col">
                <span className="text-h3 text-fg-1">{copy.days[window.day]}</span>
                <span className="figure text-label text-fg-2">{copy.range(window.from, window.to)}</span>
              </span>
              <span className="text-body text-fg-2">
                <AiMark source={data.source === 'ai' ? 'ai' : 'template'}>{window.why}</AiMark>
              </span>
            </li>
          ))}
        </ol>
        <p className="m-0 flex items-start gap-2 text-label text-fg-3" data-posting-note={data.source}>
          <Info aria-hidden="true" size={13} className="mt-0.5 shrink-0" />
          {data.source === 'ai' ? copy.noteAi : copy.noteRule(PLATFORM_NAME[data.platform])}
        </p>
      </>
    );

  if (bare) {
    return (
      <section className={cn('flex flex-col gap-3', className)} data-posting-times={data?.source ?? 'loading'}>
        {head}
        {body}
      </section>
    );
  }
  return (
    <Surface as="section" level={1} padding="md" className={cn('flex flex-col gap-3', className)} data-posting-times={data?.source ?? 'loading'}>
      {head}
      {body}
    </Surface>
  );
}
