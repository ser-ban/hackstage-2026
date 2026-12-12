// Money arithmetic in integer euro cents (docs/04-contracts.md section 7).
// Pure code, no I/O. Used by the deal endpoint and by both UIs so the numbers cannot differ.
import {
  DEAL_DISCLAIMER,
  INVOICE_DUE_DAYS,
  MANAGER_COMMISSION_BPS,
  PLATFORM_FEE_BPS,
  VAT_NOTE,
  WITHHOLDING_BPS,
} from "./constants";
import type { DealDocuments, DealLine, DealTotals, Offer, Payee } from "./contracts";

/** A computed line: Math.round(base * bps / 10000). */
export function bpsOf(baseCents: number, bps: number): number {
  return Math.round((baseCents * bps) / 10000);
}

/** The platform fee the brand pays on top of the talent subtotal. */
export function platformFeeCents(subtotalCents: number): number {
  return bpsOf(subtotalCents, PLATFORM_FEE_BPS);
}

/** Withheld at source: 6% of the fee for an individual, nothing for a company. */
export function withholdingCents(feeCents: number, payee: Payee): number {
  return payee === "individual" ? bpsOf(feeCents, WITHHOLDING_BPS) : 0;
}

/** The manager's own commission on a managed line (a display preview). */
export function managerCommissionCents(feeCents: number): number {
  return bpsOf(feeCents, MANAGER_COMMISSION_BPS);
}

/**
 * What one fee turns into for the payee.
 * company: commission 20%, nothing withheld, netCents = fee - commission (what the talent receives).
 * individual: no commission, 6% withheld, netCents = fee - withheld.
 */
export function offerBreakdown(
  feeCents: number,
  payee: Payee,
): { feeCents: number; commissionCents: number | null; withheldCents: number; netCents: number } {
  if (payee === "company") {
    const commissionCents = managerCommissionCents(feeCents);
    return { feeCents, commissionCents, withheldCents: 0, netCents: feeCents - commissionCents };
  }
  const withheldCents = withholdingCents(feeCents, payee);
  return { feeCents, commissionCents: null, withheldCents, netCents: feeCents - withheldCents };
}

/** Subtotal, platform fee, total and what is left of the budget. Totals are sums of rounded lines. */
export function offerTotals(
  priceCents: number[],
  budgetCents: number | null,
): { subtotalCents: number; platformFeeCents: number; totalCents: number; budgetLeftCents: number | null } {
  const subtotalCents = priceCents.reduce((sum, cents) => sum + cents, 0);
  const feeCents = platformFeeCents(subtotalCents);
  const totalCents = subtotalCents + feeCents;
  return {
    subtotalCents,
    platformFeeCents: feeCents,
    totalCents,
    budgetLeftCents: budgetCents === null ? null : budgetCents - totalCents,
  };
}

/** One line of the deal, from an accepted offer. */
export function dealLine(offer: Offer): DealLine {
  const feeCents = offer.agreedPriceCents ?? offer.currentPriceCents;
  const withheldCents = withholdingCents(feeCents, offer.payee);
  const managed = offer.managerId !== null;
  const commissionCents = managed ? managerCommissionCents(feeCents) : null;
  return {
    offerId: offer.id,
    creator: {
      id: offer.creator.id,
      name: offer.creator.name,
      handle: offer.creator.handle,
      platform: offer.creator.platform,
    },
    deliverable: offer.deliverable,
    dueDate: offer.dueDate,
    feeCents,
    payee: offer.payee,
    contractType: offer.payee === "individual" ? "copyright_assignment" : "services_agreement",
    viaManager: offer.creator.manager ? offer.creator.manager.name : null,
    withheldCents,
    netToPayeeCents: feeCents - withheldCents,
    managerCommissionCents: commissionCents,
    toTalentCents: commissionCents === null ? null : feeCents - commissionCents,
  };
}

/** Totals over the deal lines. */
export function dealTotals(lines: DealLine[], budgetCents: number | null): DealTotals {
  const totals = offerTotals(
    lines.map((line) => line.feeCents),
    budgetCents,
  );
  const copyrightContracts = lines.filter((line) => line.payee === "individual").length;
  const servicesAgreements = lines.filter((line) => line.payee === "company").length;
  return {
    creators: lines.length,
    documents: copyrightContracts + servicesAgreements,
    subtotalCents: totals.subtotalCents,
    platformFeeBps: PLATFORM_FEE_BPS,
    platformFeeCents: totals.platformFeeCents,
    totalCents: totals.totalCents,
    withheldTotalCents: lines.reduce((sum, line) => sum + line.withheldCents, 0),
    netToPayeesCents: lines.reduce((sum, line) => sum + line.netToPayeeCents, 0),
    copyrightContracts,
    servicesAgreements,
    budgetCents,
    budgetUsedCents: totals.totalCents,
    budgetLeftCents: totals.budgetLeftCents,
  };
}

function addDays(isoDate: string, days: number): string {
  const date = new Date(`${isoDate}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

/**
 * The deal view-model of one campaign, computed from that campaign's offers. Nothing is stored.
 * `offers` may hold other campaigns too; only those of `campaignId` are used.
 */
export function computeDeal(campaignId: string, offers: Offer[]): DealDocuments {
  const own = offers.filter((offer) => offer.campaignId === campaignId);
  // Lines in the order the offers were created; the most recent offer names brand and budget.
  // The sort is stable: offers created in the same millisecond keep the order they were given in.
  const byCreated = [...own].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const latest = byCreated.length > 0 ? byCreated[byCreated.length - 1] : null;
  const accepted = byCreated.filter((offer) => offer.status === "accepted");
  const openOffers = own.filter(
    (offer) => offer.status === "sent" || offer.status === "viewed" || offer.status === "countered",
  ).length;

  const lines = accepted.map(dealLine);
  const budgetCents = latest ? latest.budgetCents : null;
  const state = accepted.length === 0 ? "empty" : openOffers > 0 ? "partial" : "ready";

  let invoice: DealDocuments["invoice"] = null;
  if (accepted.length > 0) {
    const acceptedAt = accepted
      .flatMap((offer) => offer.events.filter((event) => event.type === "accepted").map((event) => event.at))
      .sort();
    const lastAt = acceptedAt.length > 0 ? acceptedAt[acceptedAt.length - 1] : accepted[0].updatedAt;
    const issueDate = lastAt.slice(0, 10);
    invoice = {
      number: `LM-${issueDate.slice(0, 4)}-0001`,
      issueDate,
      dueDate: addDays(issueDate, INVOICE_DUE_DAYS),
    };
  }

  return {
    campaignId,
    state,
    brand: latest ? latest.brand : null,
    briefTitle: latest ? latest.brief.title : null,
    openOffers,
    lines,
    totals: dealTotals(lines, budgetCents),
    vatNote: VAT_NOTE,
    invoice,
    disclaimer: DEAL_DISCLAIMER,
  };
}
