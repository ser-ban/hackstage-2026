import type { DealTotals } from '@shared/contracts';
import { Money, Surface } from '@/ui';
import { fill } from '../inbox/fill';
import { copy } from './copy';

/** The summary sentence: creators, the invoice, contracts, tax, budget. Every number comes from the deal's totals. */
export function CountersRow({ totals }: { totals: DealTotals }) {
  const amount = (cents: number) => <Money cents={cents} size="sm" className="text-[length:inherit]" />;
  const { budgetCents, budgetLeftCents } = totals;
  const hasBudget = budgetCents !== null && budgetLeftCents !== null;
  return (
    <Surface level={1}>
      <p className="m-0 text-body-lg text-fg-1">
        {fill(copy.counters(totals.creators, totals.documents, hasBudget), {
          tax: amount(totals.withheldTotalCents),
          used: amount(totals.budgetUsedCents),
          budget: hasBudget ? amount(budgetCents) : null,
          left: hasBudget ? amount(budgetLeftCents) : null,
        })}
      </p>
    </Surface>
  );
}
