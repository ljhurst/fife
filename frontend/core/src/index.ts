export { calculateMaximize401k } from '#/401k/maximize.ts';
export type { Maximize401kBreakdown, Maximize401kInput } from '#/401k/maximize.ts';
export {
    CAPITAL_LOSS_INCOME_OFFSET_LIMIT,
    LONG_TERM_CAPITAL_GAINS_TAX_RATE,
    ORDINARY_INCOME_TAX_RATE,
    calculateDiscountAmount,
    calculateSaleOutcome,
    calculateScenario,
} from '#/espp/calculations.ts';
export type {
    ESPPDisposition,
    ESPPDispositions,
    ESPPGains,
    ESPPSaleOutcome,
    ESPPScenario,
    ESPPTaxes,
} from '#/espp/calculations.ts';
export { ESPPDispositionName } from '#/espp/disposition-name.ts';
export { parseLot, parsePurchase } from '#/espp/lot.ts';
export type { ESPPLot, ESPPLotRecord, ESPPPurchase, ESPPSale, NewESPPLot } from '#/espp/lot.ts';
export type { ESPPPlan, ESPPPlanTerms, NewESPPPlan } from '#/espp/plan.ts';
export { ESPPTaxOutcome } from '#/espp/tax-outcome.ts';
export { calculatePaychecksRemaining } from '#/paycheck/remaining.ts';
export type { PaychecksRemainingInput } from '#/paycheck/remaining.ts';
export { PaySchedule, isPaySchedule } from '#/paycheck/schedule.ts';
export { DEFAULT_TAX_RATES } from '#/tax-rates.ts';
export type { TaxRates } from '#/tax-rates.ts';
