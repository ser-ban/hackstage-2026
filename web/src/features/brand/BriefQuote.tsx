import type { ParsedBrief } from '@shared/contracts';
import { Chip, Money, Quote } from '@/ui';
import { copy } from './copy';

export interface BriefQuoteProps {
  text: string;
  brief: ParsedBrief | null;
  /** True while the index tab is open: no euro amount anywhere on the page. */
  hideMoney?: boolean;
}

function Slot({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <Chip size="lg">
      <span className="text-fg-3">{label}</span>{" "}
      <span className="text-fg-1">{children}</span>
    </Chip>
  );
}

/** The brief in a Quote with the parsed slots as read-only chips. Empty slots are skipped. */
export function BriefQuote({ text, brief, hideMoney = false }: BriefQuoteProps) {
  return (
    <div className="flex flex-col gap-4">
      <Quote attribution={copy.briefAttribution}>{text}</Quote>
      {brief ? (
        <div className="flex flex-wrap gap-2" aria-label="Parsed brief">
          {brief.product ? <Slot label={copy.slotProduct}>{brief.product}</Slot> : null}
          {brief.audience ? <Slot label={copy.slotAudience}>{brief.audience}</Slot> : null}
          {brief.platforms.length > 0 ? (
            <Slot label={copy.slotPlatforms}>{brief.platforms.map((p) => copy.platformNames[p]).join(', ')}</Slot>
          ) : null}
          {brief.cities.length > 0 ? <Slot label={copy.slotCities}>{brief.cities.join(', ')}</Slot> : null}
          {brief.budgetCents !== null && !hideMoney ? (
            <Slot label={copy.slotBudget}>
              <Money cents={brief.budgetCents} size="sm" />
            </Slot>
          ) : null}
          {brief.niches.length > 0 ? <Slot label={copy.slotNiches}>{brief.niches.join(', ')}</Slot> : null}
        </div>
      ) : null}
    </div>
  );
}
