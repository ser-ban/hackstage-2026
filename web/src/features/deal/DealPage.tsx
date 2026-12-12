import { useState, type ReactNode } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Files, FileText } from 'lucide-react';
import { BrandRail, EXAMPLE_BRAND } from '@/app';
import { useDeal } from '@/lib';
import { Banner, Button, Chip, EmptyState, ErrorState, Overline, PageShell, Skeleton, Stagger, Surface } from '@/ui';
import { ContractingRows } from './ContractingRows';
import { ContractPreview } from './ContractPreview';
import { copy } from './copy';
import { CountersRow } from './CountersRow';
import { InvoiceBlock } from './InvoiceBlock';
import { InvoicePreview } from './InvoicePreview';
import { PackPreview } from './PackPreview';

// Main column and a side column of 300 to 360 px from 980 px, as on the tracker. In a short window (the
// stage at 125% zoom is 1024 x 576) the page tightens so the invoice and both contracting rows are above the fold.
const PAGE = 'grid gap-6 lg:grid-cols-[minmax(0,1fr)_clamp(300px,28vw,360px)] lg:items-start [@media(max-height:640px)]:gap-4';
// The panel an empty or failed page shows instead of its content: centred, with the dot grid, down to the fold.
const STATE_PANEL = 'relative flex min-h-[min(520px,calc(100vh-260px))] items-center justify-center overflow-hidden rounded-lg';

/** `/brand/c/:campaignId/summary`: what was booked, rendered from one server-computed object. */
export function DealPage() {
  const { campaignId = '' } = useParams();
  const query = useDeal(campaignId);
  const deal = query.data;
  const [previewId, setPreviewId] = useState<string | null>(null);
  const [invoiceOpen, setInvoiceOpen] = useState(false);
  const [packOpen, setPackOpen] = useState(false);

  const trackerPath = `/brand/c/${encodeURIComponent(campaignId)}`;
  const brand = deal?.brand ?? EXAMPLE_BRAND;

  let body: ReactNode;
  if (deal === undefined) {
    body = query.isError ? (
      <Surface level={1} padding="none" className={STATE_PANEL}>
        <div aria-hidden="true" className="tex-dots" style={{ zIndex: 0 }} />
        <ErrorState className="relative items-center px-6 text-center" onRetry={() => void query.refetch()} />
      </Surface>
    ) : (
      <div className={PAGE} aria-hidden="true">
        <div className="flex flex-col gap-6">
          <Skeleton shape="block" height={280} />
          <Skeleton shape="block" height={180} />
        </div>
        <div className="flex flex-col gap-4">
          <Skeleton shape="block" height={152} />
          <Skeleton shape="block" height={104} />
        </div>
      </div>
    );
  } else if (deal.state === 'empty') {
    body = (
      <Surface level={1} padding="none" className={STATE_PANEL}>
        <div aria-hidden="true" className="tex-dots" style={{ zIndex: 0 }} />
        <EmptyState
          className="relative items-center px-6 text-center"
          icon={<FileText />}
          title={copy.empty}
          action={
            <Button asChild variant="ghost">
              <Link to={trackerPath}>{copy.backToTracker}</Link>
            </Button>
          }
        />
      </Surface>
    );
  } else {
    body = (
      <>
        {deal.state === 'partial' ? <Banner tone="info">{copy.partial(deal.openOffers)}</Banner> : null}
        {/* The documents in the main column; the counted numbers and the budget beside them. */}
        <div className={PAGE}>
          <Stagger className="flex min-w-0 flex-col gap-6 [@media(max-height:800px)]:gap-4">
            <InvoiceBlock deal={deal} onPreview={() => setInvoiceOpen(true)} />
            <ContractingRows deal={deal} onPreview={setPreviewId} />
          </Stagger>
          <Stagger as="aside" className="flex min-w-0 flex-col gap-4">
            <CountersRow totals={deal.totals} />
            {/* Every document of the campaign in one dialog and one print. */}
            <Surface level={1} padding="none" className="flex flex-col gap-2.5 px-4 pb-4 pt-3.5">
              <Overline as="div">{copy.packTitle}</Overline>
              {/* In a short window (the stage at 125%) the count is left out so the button stays above the fold. */}
              <p className="m-0 text-label text-fg-2 [@media(max-height:640px)]:hidden">{copy.packCount(deal.lines.length)}</p>
              <Button variant="ghost" onClick={() => setPackOpen(true)} iconLeft={<Files aria-hidden="true" />} className="self-start">
                {copy.openPack}
              </Button>
            </Surface>
          </Stagger>
        </div>
        <ContractPreview
          deal={deal}
          line={deal.lines.find((line) => line.offerId === previewId) ?? null}
          onClose={() => setPreviewId(null)}
        />
        <InvoicePreview deal={deal} open={invoiceOpen} onClose={() => setInvoiceOpen(false)} />
        <PackPreview deal={deal} open={packOpen} onClose={() => setPackOpen(false)} />
      </>
    );
  }

  return (
    <PageShell
      area="brand"
      identity={{ name: brand.name, detail: brand.contact }}
      // The deal's lines are the accepted offers, in order: the first one is where Preview leads.
      rail={<BrandRail page="booked" campaignId={campaignId} offers={deal?.lines.map((line) => ({ id: line.offerId, status: 'accepted' as const, createdAt: '' }))} />}
      // Up to 800 px high the rail's 24 px come out of the page's own top padding and gaps, so the rows keep their place.
      className="[@media(min-height:641px)_and_(max-height:800px)]:pt-4 [@media(max-height:640px)]:pt-3"
    >
      <div className="flex flex-col gap-5 [@media(max-height:800px)]:gap-4">
        {/* In a short window the way back sits at the right end of the title's line instead of above it. */}
        <header className="flex flex-col gap-2 [@media(max-height:640px)]:flex-row-reverse [@media(max-height:640px)]:flex-wrap [@media(max-height:640px)]:items-center [@media(max-height:640px)]:justify-between">
          {deal !== undefined && deal.state !== 'empty' ? (
            <Button asChild variant="quiet" size="sm" iconLeft={<ArrowLeft aria-hidden="true" />} className="-ml-2.5 self-start [@media(max-height:640px)]:-mr-2.5 [@media(max-height:640px)]:ml-0 [@media(max-height:640px)]:self-auto">
              <Link to={trackerPath}>{copy.backToTracker}</Link>
            </Button>
          ) : null}
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <h1 className="m-0 text-h1 text-fg-1">{copy.title}</h1>
            <Chip>{copy.tag}</Chip>
          </div>
        </header>
        {body}
      </div>
    </PageShell>
  );
}
