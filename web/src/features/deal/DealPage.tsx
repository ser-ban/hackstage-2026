import { useState, type ReactNode } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { EXAMPLE_BRAND } from '@/app';
import { useDeal } from '@/lib';
import { Banner, Button, Chip, EmptyState, ErrorState, PageShell, Skeleton } from '@/ui';
import { ContractingRows } from './ContractingRows';
import { ContractPreview } from './ContractPreview';
import { copy } from './copy';
import { CountersRow } from './CountersRow';
import { InvoiceBlock } from './InvoiceBlock';
import { InvoicePreview } from './InvoicePreview';

/** `/brand/c/:campaignId/summary`: what was booked, rendered from one server-computed object. */
export function DealPage() {
  const { campaignId = '' } = useParams();
  const query = useDeal(campaignId);
  const deal = query.data;
  const [previewId, setPreviewId] = useState<string | null>(null);
  const [invoiceOpen, setInvoiceOpen] = useState(false);

  const trackerPath = `/brand/c/${encodeURIComponent(campaignId)}`;
  const brand = deal?.brand ?? EXAMPLE_BRAND;

  let body: ReactNode;
  if (deal === undefined) {
    body = query.isError ? (
      <ErrorState onRetry={() => void query.refetch()} />
    ) : (
      <div className="grid gap-6 lg:grid-cols-2" aria-hidden="true">
        <Skeleton shape="block" height={300} />
        <Skeleton shape="block" height={300} />
      </div>
    );
  } else if (deal.state === 'empty') {
    body = (
      <EmptyState
        title={copy.empty}
        action={
          <Button asChild variant="ghost">
            <Link to={trackerPath}>{copy.backToTracker}</Link>
          </Button>
        }
      />
    );
  } else {
    body = (
      <>
        {deal.state === 'partial' ? <Banner tone="info">{copy.partial(deal.openOffers)}</Banner> : null}
        <div className="grid gap-6 lg:grid-cols-2 lg:items-start lg:gap-8">
          <InvoiceBlock deal={deal} onPreview={() => setInvoiceOpen(true)} />
          <ContractingRows deal={deal} onPreview={setPreviewId} />
        </div>
        <CountersRow totals={deal.totals} />
        <ContractPreview
          deal={deal}
          line={deal.lines.find((line) => line.offerId === previewId) ?? null}
          onClose={() => setPreviewId(null)}
        />
        <InvoicePreview deal={deal} open={invoiceOpen} onClose={() => setInvoiceOpen(false)} />
      </>
    );
  }

  return (
    <PageShell area="brand" identity={{ name: brand.name, detail: brand.contact }}>
      <div className="flex flex-col gap-6">
        <header className="flex flex-col gap-3">
          {deal !== undefined && deal.state !== 'empty' ? (
            <Button asChild variant="quiet" size="sm" iconLeft={<ArrowLeft aria-hidden="true" size={18} />} className="self-start px-0">
              <Link to={trackerPath}>{copy.backToTracker}</Link>
            </Button>
          ) : null}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <h1 className="m-0 text-h1 text-fg-1">{copy.title}</h1>
            <Chip>{copy.tag}</Chip>
          </div>
        </header>
        {body}
      </div>
    </PageShell>
  );
}
