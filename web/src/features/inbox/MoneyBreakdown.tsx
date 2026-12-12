import type { ReactNode } from 'react';
import { MANAGER_COMMISSION_BPS, WITHHOLDING_BPS } from '@shared/constants';
import { cn } from '@/lib';
import { Money, Surface } from '@/ui';
import type { BreakdownModel } from './breakdown';
import { copy } from './copy';

export interface MoneyBreakdownProps {
  model: BreakdownModel;
  /** The profile's name, for the "receives" row. */
  name: string;
  /** The offer was accepted while the viewer watched: a gold band crosses the "receives" row once. */
  signed?: boolean;
  /** Shown between the card and the note under it: the price check. */
  children?: ReactNode;
  className?: string;
}

/**
 * The receipt the manager reads top to bottom: the amount on the table, the one deduction, then
 * what the talent receives. The only gold amount is the "receives" row, and it is the one large
 * figure of the screen. Amounts count to a new value when the counter moves.
 */
export function MoneyBreakdown({ model, name, signed = false, children, className }: MoneyBreakdownProps) {
  const { muted } = model;
  const deductionLabel =
    model.deduction.kind === 'commission'
      ? copy.breakdown.commission(MANAGER_COMMISSION_BPS / 100)
      : copy.breakdown.tax(WITHHOLDING_BPS / 100);
  const note = model.payee === 'company' ? copy.breakdown.noteCompany : copy.breakdown.noteIndividual;

  return (
    <section aria-labelledby="offer-money" className={cn('flex flex-col gap-2.5 [@media(max-height:640px)]:gap-2', className)}>
      <h2 id="offer-money" className="m-0 text-micro text-fg-3">
        {copy.breakdownHeading}
      </h2>
      <Surface level={2} padding="none" className="overflow-hidden">
        <dl className="m-0">
          <div className="flex flex-col gap-2 px-4 pb-3.5 pt-3.5 lg:px-3 min-[1100px]:px-4 [@media(max-height:640px)]:gap-1.5 [@media(max-height:640px)]:pb-2.5 [@media(max-height:640px)]:pt-2.5">
            {model.amounts.map((line) => (
              <div key={line.kind} className="rise flex items-baseline justify-between gap-3">
                <dt className={cn('text-label', muted || line.strike ? 'text-fg-3' : 'text-fg-1')}>{copy.breakdown[line.kind]}</dt>
                <dd className="m-0 text-right">
                  <Money cents={line.cents} size="md" tone={muted ? 'muted' : 'plain'} strike={line.strike} countUp />
                </dd>
              </div>
            ))}
            <div className="flex items-baseline justify-between gap-3">
              {/* In the narrow column the label takes two lines; balanced, so the break falls before the bracket. */}
              <dt className="text-label text-fg-3 [text-wrap:balance]">{deductionLabel}</dt>
              <dd className="m-0 text-right">
                <Money cents={model.deduction.cents} size="sm" tone="muted" negative countUp />
              </dd>
            </div>
          </div>
          <div
            className={cn(
              'relative flex flex-wrap items-end justify-between gap-x-4 gap-y-1 border-t px-4 pb-3.5 pt-3 lg:px-3 min-[1100px]:px-4 [@media(max-height:640px)]:pb-2.5 [@media(max-height:640px)]:pt-2',
              muted ? 'border-rule-1' : 'border-money-rule',
            )}
            style={muted ? undefined : { backgroundImage: 'linear-gradient(180deg, var(--money-wash), rgba(232, 184, 76, 0.05))' }}
          >
            {signed ? <span aria-hidden="true" className="sign" /> : null}
            <dt className={cn('pb-[3px] text-label', muted ? 'text-fg-3' : 'text-fg-1')}>{copy.breakdown.receives(name)}</dt>
            <dd className="m-0 ml-auto text-right">
              <Money cents={model.netCents} size="xl" tone={muted ? 'muted' : 'gold'} countUp countFrom={muted ? undefined : 0} />
            </dd>
          </div>
        </dl>
      </Surface>
      {/* The check comes before the note: in a short window the note is the part that may fall below the fold. */}
      {children}
      <p className="m-0 text-label text-fg-3">{note}</p>
    </section>
  );
}
