// Rule 5 of docs/15-content-addon.md: no price, fee or budget on the content screen. Briefs often
// end with the budget ("12.000 EUR."), so the quoted brief leaves out every sentence that names money.

const MONEY = /€|\$|\b(?:eur|euro|euros|ron|lei|leu|usd|dolari|dollars?)\b/i;

/** The brief as written, minus the sentences that carry an amount. Empty when nothing is left. */
export function briefWithoutMoney(text: string): string {
  return text
    .split(/(?<=[.!?])\s+/)
    .filter((sentence) => !MONEY.test(sentence))
    .join(' ')
    .trim();
}
