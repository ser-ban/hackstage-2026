import { WITHHOLDING_BPS } from '@shared/constants';
import type { DealDocuments, DealLine } from '@shared/contracts';
import { ContentEntry } from '@/app';
import { Avatar, Button, Money, Stagger, Surface } from '@/ui';
import { fill } from '../inbox/fill';
import { copy } from './copy';

function sentence(line: DealLine) {
  if (line.payee === 'company' && line.viaManager !== null) return copy.company(line.viaManager);
  const amount = (cents: number) => <Money cents={cents} size="sm" className="text-fg-1" />;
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
    <section aria-labelledby="deal-contracting" className="flex flex-col gap-3 [@media(max-height:640px)]:gap-2">
      <h2 id="deal-contracting" className="m-0 text-h2 text-fg-1">
        {copy.contractingHeading}
      </h2>
      <Surface level={1} padding="none" className="overflow-hidden">
        <Stagger as="ul" className="m-0 list-none divide-y divide-rule-1 p-0">
          {deal.lines.map((line) => (
            <li key={line.offerId} className="flex flex-col gap-2 px-4 py-3 [@media(max-height:640px)]:gap-1 [@media(max-height:640px)]:py-2">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                <Avatar id={line.creator.id} name={line.creator.name} size="sm" ring="example" />
                <span className="min-w-0 flex-1 truncate text-h3 text-fg-1">{line.creator.name}</span>
                <ContentEntry offerId={line.offerId} viewer="brand" />
                <Button variant="ghost" size="sm" onClick={() => onPreview(line.offerId)}>
                  {copy.previewContract}
                </Button>
              </div>
              <p className="m-0 pl-11 text-body text-fg-2 [@media(max-height:640px)]:text-label">{sentence(line)}</p>
              {line.payee === 'individual' ? <p className="m-0 pl-11 text-label text-fg-3">{copy.individualNote(WITHHOLDING_BPS / 100)}</p> : null}
            </li>
          ))}
        </Stagger>
      </Surface>
      <p className="m-0 text-label text-fg-3">{copy.adLabel}</p>
    </section>
  );
}
