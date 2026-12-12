import type { DealTotals } from '@shared/contracts';
import { formatEur } from '@shared/format';
import { CountUp, Meter, Money, Overline, Surface } from '@/ui';
import { fill } from '../inbox/fill';
import { copy } from './copy';

/** A counter set as a tile: the figure on its own line, the words under it. The sentence's full stop is not drawn. */
const tile = (sentence: string) => sentence.replace(/\.$/, '');

/**
 * The summary sentence as the side column: creators, the invoice, contracts and tax as four counted
 * tiles in one panel, then the budget as a gold meter. Every number comes from the deal's totals.
 */
export function CountersRow({ totals }: { totals: DealTotals }) {
  const count = (n: number) => <CountUp value={n} from={0} className="text-figure-lg text-fg-1" />;
  const { budgetCents, budgetLeftCents } = totals;
  const hasBudget = budgetCents !== null && budgetLeftCents !== null;
  const over = hasBudget && budgetLeftCents < 0;
  const slots = {
    creators: count(totals.creators),
    invoices: count(1),
    contracts: count(totals.documents),
    tax: <Money cents={totals.withheldTotalCents} size="lg" countUp countFrom={0} />,
    used: <Money cents={totals.budgetUsedCents} size="lg" tone="gold" countUp countFrom={0} />,
    budget: hasBudget ? <Money cents={budgetCents} size="md" /> : null,
    left: hasBudget ? <Money cents={budgetLeftCents} size="md" countUp countFrom={budgetCents} /> : null,
    // Over the budget: the amount over, in the error colour, as the offer drawer says it.
    over: hasBudget ? <Money cents={Math.abs(budgetLeftCents)} size="md" className="text-state-no" /> : null,
  };
  const sentences = copy.counters(totals.creators, totals.documents, hasBudget, over);
  const tiles = hasBudget ? sentences.slice(0, -1) : sentences;
  const budget = hasBudget ? sentences[sentences.length - 1] : null;
  return (
    <>
      <Surface level={1} padding="none" className="overflow-hidden">
        {/* The 1 px gaps of the grid show the panel's rule colour as hairlines between the tiles. */}
        <div className="grid grid-cols-2 gap-px bg-rule-1">
          {tiles.map((sentence) => (
            <p key={sentence} className="m-0 flex min-h-[76px] flex-col justify-start gap-1 bg-surface-1 px-4 pb-3 pt-3.5 text-label text-fg-3">
              {fill(tile(sentence), slots)}
            </p>
          ))}
        </div>
      </Surface>
      {budget !== null && hasBudget ? (
        <Surface level={1} padding="none" className="flex flex-col gap-2.5 px-4 pb-4 pt-3.5">
          <Overline as="div">{copy.budget}</Overline>
          {/* The two halves of the sentence can sit on two lines in a narrow column, so the comma between them is not drawn. */}
          <p className="m-0 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 text-label text-fg-3">
            {tile(budget)
              .split(', ')
              .map((half) => (
                <span key={half} className="inline-flex items-baseline gap-x-1.5 whitespace-nowrap">
                  {fill(half, slots)}
                </span>
              ))}
          </p>
          <Meter
            label={copy.budget}
            value={totals.budgetUsedCents}
            max={budgetCents}
            tone="money"
            size="md"
            valueText={tile(budget)
              .replace('{used}', formatEur(totals.budgetUsedCents))
              .replace('{budget}', formatEur(budgetCents))
              .replace('{left}', formatEur(budgetLeftCents))
              .replace('{over}', formatEur(Math.abs(budgetLeftCents)))}
          />
        </Surface>
      ) : null}
    </>
  );
}
