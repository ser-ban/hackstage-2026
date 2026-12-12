import type { DealTotals } from '@shared/contracts';
import { formatCount } from '@shared/format';
import { Money, Surface } from '@/ui';
import { fill } from '../inbox/fill';
import { copy } from './copy';

/**
 * The summary sentence: creators, the invoice, contracts, tax, budget. Every number comes from the
 * deal's totals. The figures are 28 px: these are the numbers read out on stage.
 */
export function CountersRow({ totals }: { totals: DealTotals }) {
  const count = (n: number) => <span className="figure text-figure-lg text-fg-1">{formatCount(n)}</span>;
  const amount = (cents: number) => <Money cents={cents} size="lg" />;
  const { budgetCents, budgetLeftCents } = totals;
  const hasBudget = budgetCents !== null && budgetLeftCents !== null;
  const slots = {
    creators: count(totals.creators),
    invoices: count(1),
    contracts: count(totals.documents),
    tax: amount(totals.withheldTotalCents),
    used: amount(totals.budgetUsedCents),
    budget: hasBudget ? amount(budgetCents) : null,
    left: hasBudget ? amount(budgetLeftCents) : null,
  };
  return (
    <Surface level={1}>
      <p className="m-0 flex flex-wrap items-baseline gap-x-6 gap-y-1 text-body-lg text-fg-2">
        {copy.counters(totals.creators, totals.documents, hasBudget).map((sentence) => (
          <span key={sentence} className="sm:whitespace-nowrap">
            {fill(sentence, slots)}
          </span>
        ))}
      </p>
    </Surface>
  );
}
