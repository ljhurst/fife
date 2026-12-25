/** Flat rates as fractions, so 24% is 0.24. */
interface TaxRates {
    readonly federalOrdinary: number;
    readonly federalLongTerm: number;
    readonly state: number;
    readonly local: number;
}

const DEFAULT_TAX_RATES: TaxRates = {
    federalOrdinary: 0.24,
    federalLongTerm: 0.15,
    state: 0,
    local: 0,
};

export { DEFAULT_TAX_RATES };
export type { TaxRates };
