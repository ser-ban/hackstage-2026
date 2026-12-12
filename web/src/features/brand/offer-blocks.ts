// Pure parts of the offer drawer (A3): block state, quantity and amount rules, totals, the request.
import type { CreateOfferRequest, ParsedBrief, RosterItem } from '@shared/contracts';
import { offerTotals } from '@shared/money';
import { forQuantity } from '@shared/pricing';
import { EXAMPLE_BRAND } from '@/app/example-brand';

export type BlockState = 'idle' | 'sending' | 'sent' | 'failed';

export interface OfferBlockState {
  /** Created with the block; kept until the drawer closes after full success. */
  id: string;
  qty: number;
  dueDate: string;
  amountCents: number;
  /** The brand typed an amount: a quantity change no longer overwrites it. */
  typed: boolean;
  message: string;
  state: BlockState;
}

const pad = (n: number) => String(n).padStart(2, '0');

/** YYYY-MM-DD in the local time zone, `days` after `from`. */
export function localIsoDate(from: Date, days = 0): string {
  const d = new Date(from.getFullYear(), from.getMonth(), from.getDate() + days);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** The anchor of an item at a quantity: its unit values times the quantity. */
export function anchorAt(item: RosterItem, qty: number) {
  return forQuantity({ estimate: item.estimate, anchorCents: item.anchorCents }, qty);
}

export function newBlock(item: RosterItem, id: string, now: Date = new Date()): OfferBlockState {
  return { id, qty: 1, dueDate: localIsoDate(now, 30), amountCents: item.anchorCents, typed: false, message: '', state: 'idle' };
}

/** Quantity change: the amount follows the anchor unless the brand typed one. */
export function withQty(block: OfferBlockState, item: RosterItem, qty: number): OfferBlockState {
  return { ...block, qty, amountCents: block.typed ? block.amountCents : anchorAt(item, qty).anchorCents };
}

export function withAmount(block: OfferBlockState, amountCents: number): OfferBlockState {
  return { ...block, amountCents, typed: true };
}

/** The numbers of the totals line: subtotal, fee, total, budget. */
export function totalsOf(amounts: number[], budgetCents: number | null) {
  const t = offerTotals(amounts, budgetCents);
  return { subtotalCents: t.subtotalCents, feeCents: t.platformFeeCents, totalCents: t.totalCents, budgetCents };
}

export function buildOfferRequest(args: {
  block: OfferBlockState;
  item: RosterItem;
  campaignId: string;
  brief: ParsedBrief;
  briefText: string;
}): CreateOfferRequest {
  const { block, item, campaignId, brief, briefText } = args;
  const message = block.message.trim();
  return {
    id: block.id,
    campaignId,
    brand: { name: EXAMPLE_BRAND.name, contact: EXAMPLE_BRAND.contact },
    brief: { title: brief.title, summary: brief.summary, text: briefText, lang: brief.lang },
    budgetCents: brief.budgetCents,
    creatorId: item.creator.id,
    fit: { level: item.fitLevel, reason: item.reason, reasonSource: item.reasonSource, evidence: item.evidence, caveat: item.caveat },
    deliverable: { type: item.deliverable.type, qty: block.qty },
    dueDate: block.dueDate,
    message: message === '' ? null : message,
    priceCents: block.amountCents,
  };
}

/** True when the date is a real YYYY-MM-DD from tomorrow on, in local time. */
export function isDueDateValid(dueDate: string, now: Date = new Date()): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(dueDate) && dueDate >= localIsoDate(now, 1);
}

/** How far the total goes past the budget, in cents; null when there is no budget or the total fits. */
export function overBudgetCents(amounts: number[], budgetCents: number | null): number | null {
  const left = offerTotals(amounts, budgetCents).budgetLeftCents;
  return left !== null && left < 0 ? Math.abs(left) : null;
}
