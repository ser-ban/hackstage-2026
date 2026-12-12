import type { DealDocuments, DealLine } from '@shared/contracts';
import { ContentEntry } from '@/app';
import { Avatar, Button, Money, Surface } from '@/ui';
import { fill } from '../inbox/fill';
import { copy } from './copy';

function sentence(line: DealLine) {
  if (line.payee === 'company' && line.viaManager !== null) return copy.company(line.viaManager);
  const amount = (cents: number) => <Money cents={cents} size="sm" className="text-[length:inherit]" />;
  return fill(copy.individual, { tax: amount(line.withheldCents), net: amount(line.netToPayeeCents) });
}

export interface ContractingRowsProps {
  deal: DealDocuments;
  /** Opens the contract preview of one line. */
  onPreview: (offerId: string) => void;
}

/** How each accepted offer is contracted: through the manager's company, or as an individual with the tax withheld. */
export function ContractingRows({ deal, onPreview }: ContractingRowsProps) {
  return (
    <section aria-labelledby="deal-contracting" className="flex flex-col gap-4">
      <h2 id="deal-contracting" className="m-0 text-h2 text-fg-1">
        {copy.contractingHeading}
      </h2>
      <ul className="m-0 flex list-none flex-col gap-3 p-0">
        {deal.lines.map((line) => (
          <Surface as="li" key={line.offerId} level={1} className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <Avatar id={line.creator.id} name={line.creator.name} ring="example" />
              <span className="min-w-0 flex-1 truncate text-h3 text-fg-1">{line.creator.name}</span>
              <ContentEntry offerId={line.offerId} viewer="brand" />
              <Button variant="ghost" onClick={() => onPreview(line.offerId)}>
                {copy.previewContract}
              </Button>
            </div>
            <p className="m-0 text-body-lg text-fg-1">{sentence(line)}</p>
          </Surface>
        ))}
      </ul>
    </section>
  );
}
