export {
    CAPITAL_LOSS_INCOME_OFFSET_LIMIT,
    LONG_TERM_CAPITAL_GAINS_TAX_RATE,
    ORDINARY_INCOME_TAX_RATE,
    clearMarketDependentValues,
    createESPPSaleTaxes,
    loadESPPPurchasesTaxes,
    updateMarketDependentValues,
} from '#/espp/calculations.ts';
export type {
    ESPPDisposition,
    ESPPDispositions,
    ESPPPurchaseGains,
    ESPPPurchaseTaxes,
    ESPPSaleGains,
    ESPPSaleTaxes,
    ESPPTaxes,
} from '#/espp/calculations.ts';
export { ESPPDispositionName } from '#/espp/disposition-name.ts';
export type { ESPPPurchase, ESPPSale } from '#/espp/purchase.ts';
export type { ESPPPurchaseInput, ESPPPurchaseRaw } from '#/espp/record.ts';
export { ESPPTaxOutcome } from '#/espp/tax-outcome.ts';
