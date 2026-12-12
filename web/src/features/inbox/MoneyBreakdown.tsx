import { MANAGER_COMMISSION_BPS, WITHHOLDING_BPS } from '@shared/constants';
import { cn } from '@/lib';
import { Money, Surface } from '@/ui';
import type { BreakdownModel } from './breakdown';
import { copy } from './copy';

export interface MoneyBreakdownProps {
  model: BreakdownModel;
  /** The profile's name, for the "receives" row. */
  name: string;
  className?: string;
}

/**
 * The receipt the manager reads top to bottom: the amount on the table, the one deduction, then
 * what the talent receives. A still panel; the only gold amount is the "receives" row.
 */
export function MoneyBreakdown({ model, name, className }: MoneyBreakdownProps) {
  const { muted } = model;
  const deductionLabel =
    model.deduction.kind === 'commission'
      ? copy.breakdown.commission(MANAGER_COMMISSION_BPS / 100)
      : copy.breakdown.tax(WITHHOLDING_BPS / 100);
  const note = model.payee === 'company' ? copy.breakdown.noteCompany : copy.breakdown.noteIndividual;

  return (
    <Surface as="section" level={2} aria-labelledby="offer-money" className={cn('flex flex-col', className)}>
      <h2 id="offer-money" className="sr-only">
        {copy.breakdownHeading}
      </h2>
      <dl className="m-0 flex flex-col gap-2">
        {model.amounts.map((line) => (
          <div key={line.kind} className="flex items-baseline justify-between gap-4">
            <dt className={cn('text-body', muted || line.strike ? 'text-fg-3' : 'text-fg-1')}>{copy.breakdown[line.kind]}</dt>
            <dd className="m-0 text-right">
              <Money cents={line.cents} size="lg" tone={muted ? 'muted' : 'plain'} strike={line.strike} />
            </dd>
          </div>
        ))}
        <div className="flex items-baseline justify-between gap-4">
          <dt className={cn('text-body', muted ? 'text-fg-3' : 'text-fg-2')}>{deductionLabel}</dt>
          <dd className="m-0 text-right">
            <Money cents={model.deduction.cents} size="md" tone={muted ? 'muted' : 'plain'} negative />
          </dd>
        </div>
        <div
          className={cn(
            'mt-2 flex items-center justify-between gap-4 border-t border-rule-2 pt-4',
            !muted && '-mx-3 rounded-sm bg-money-wash px-3 pb-4',
          )}
        >
          <dt className={cn('text-h3', muted ? 'text-fg-3' : 'text-fg-1')}>{copy.breakdown.receives(name)}</dt>
          <dd className="m-0 text-right">
            <Money cents={model.netCents} size="xl" tone={muted ? 'muted' : 'gold'} />
          </dd>
        </div>
      </dl>
      <p className="m-0 mt-4 text-body text-fg-3">{note}</p>
    </Surface>
  );
}
