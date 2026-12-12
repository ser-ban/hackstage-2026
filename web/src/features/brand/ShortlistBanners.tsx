import type { Shortlist } from '@shared/contracts';
import { Banner, Button } from '@/ui';
import { copy } from './copy';

export interface ShortlistBannersProps {
  shortlist: Shortlist;
  retrying: boolean;
  onRetry: () => void;
}

/** Each banner appears for its own state and no other. Coverage text from the server wins when present. */
export function ShortlistBanners({ shortlist, retrying, onRetry }: ShortlistBannersProps) {
  const { coverage } = shortlist;
  const coverageText = (fallback: string) => (coverage.message.trim() ? coverage.message : fallback);
  return (
    <div className="flex flex-col gap-3">
      {coverage.level === 'thin' ? <Banner tone="warn">{coverageText(copy.thin)}</Banner> : null}
      {coverage.level === 'none' ? <Banner tone="warn">{coverageText(copy.none)}</Banner> : null}
      {shortlist.source === 'fallback' ? (
        <Banner
          tone="warn"
          action={
            <Button variant="ghost" size="sm" onClick={onRetry} loading={retrying}>
              {copy.retry}
            </Button>
          }
        >
          {copy.fallback}
        </Banner>
      ) : null}
      {shortlist.cached ? <Banner tone="info">{copy.cached}</Banner> : null}
    </div>
  );
}
