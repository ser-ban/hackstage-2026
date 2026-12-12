import type { DealDocuments } from '@shared/contracts';
import { deliverableLabel } from '@shared/format';
import { Button, Money, Overline, Surface } from '@/ui';
import { copy } from './copy';

export interface InvoiceBlockProps {
  deal: DealDocuments;
  /** Opens the invoice on paper. */
  onPreview: () => void;
}

const COLS = 'grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-6 px-4';

/** One invoice for the whole campaign: a line per accepted offer, subtotal, platform fee, total. No VAT figure. */
export function InvoiceBlock({ deal, onPreview }: InvoiceBlockProps) {
  const { totals } = deal;
  return (
    <Surface as="section" level={1} padding="none" aria-labelledby="deal-invoice" className="flex flex-col overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3 [@media(max-height:640px)]:py-2">
        <div className="flex min-w-0 flex-col">
          <h2 id="deal-invoice" className="m-0 text-h2 text-fg-1">
            {copy.invoiceHeading}
          </h2>
          <p className="m-0 text-label text-fg-3">
            {copy.issuer}
            {deal.invoice ? ` · ${copy.invoiceNumber(deal.invoice.number)}` : null}
          </p>
        </div>
        <Button variant="ghost" onClick={onPreview}>
          {copy.previewInvoice}
        </Button>
      </div>
      <div aria-hidden="true" className={`${COLS} border-y border-rule-1 bg-tint-1 py-2`}>
        <Overline as="span">{copy.invoice.description}</Overline>
        <Overline as="span" className="text-right">
          {copy.invoice.amount}
        </Overline>
      </div>
      <dl className="m-0 flex flex-col">
        {deal.lines.map((line, i) => (
            <div key={line.offerId} className={`${COLS} min-h-[48px] items-center py-3 [@media(max-height:640px)]:min-h-[40px] [@media(max-height:640px)]:py-2 ${i > 0 ? 'border-t border-rule-1' : ''}`}>
              <dt className="min-w-0 text-body text-fg-1">
                {line.creator.name}
                <span className="text-fg-3"> · {deliverableLabel(line.deliverable.type, line.deliverable.qty)}</span>
              </dt>
              <dd className="m-0 text-right">
                <Money cents={line.feeCents} size="md" />
              </dd>
            </div>
        ))}
        {/* Subtotal and fee: one under the other, or side by side in a short window. */}
        <div className="grid border-t border-rule-1 py-2 [@media(max-height:640px)]:grid-cols-2 [@media(max-height:640px)]:py-1">
          <div className={`${COLS} py-1`}>
            <dt className="text-label text-fg-3">{copy.subtotal}</dt>
            <dd className="m-0 text-right">
              <Money cents={totals.subtotalCents} size="md" />
            </dd>
          </div>
          <div className={`${COLS} py-1 [@media(max-height:640px)]:border-l [@media(max-height:640px)]:border-rule-1`}>
            <dt className="text-label text-fg-3">{copy.fee(totals.platformFeeBps / 100)}</dt>
            <dd className="m-0 text-right">
              <Money cents={totals.platformFeeCents} size="md" />
            </dd>
          </div>
        </div>
        {/* The decisive amount of the page: a gold hairline above it, the figure counted. */}
        <div className={`${COLS} relative items-center bg-tint-1 py-4 [@media(max-height:640px)]:py-2.5`}>
          <span aria-hidden="true" className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-money-rule via-money-rule to-transparent" />
          <dt className="text-h3 text-fg-1">{copy.total}</dt>
          {/* Under 560 px the note goes under the amount, so the row's label keeps its room. */}
          <dd className="m-0 flex flex-wrap items-baseline justify-end gap-x-3 text-right max-sm:flex-col max-sm:items-end">
            <Money cents={totals.totalCents} size="xl" tone="gold" countUp countFrom={0} />
            <span className="text-label text-fg-3">{deal.vatNote}</span>
          </dd>
        </div>
      </dl>
    </Surface>
  );
}
