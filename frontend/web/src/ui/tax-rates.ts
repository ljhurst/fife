import type { TaxRates } from '@fife/core';

import { formatPercent, round } from '@/format/number';
import { hasAllValues } from '@/ui/form';

/** Rates as typed into a form, in percent. */
type TaxRateInputs = Record<keyof TaxRates, string>;

const TAX_RATE_FIELDS: readonly { key: keyof TaxRates; label: string }[] = [
    { key: 'federalOrdinary', label: 'Federal Ordinary Income' },
    { key: 'federalLongTerm', label: 'Federal Long-Term Gains' },
    { key: 'state', label: 'State' },
    { key: 'local', label: 'Local' },
];

function describeTaxRates(rates: TaxRates): string {
    return (
        `${formatPercent(rates.federalOrdinary)} federal ordinary income, ` +
        `${formatPercent(rates.federalLongTerm)} federal long-term capital gains, ` +
        `${formatPercent(rates.state)} state and ${formatPercent(rates.local)} local`
    );
}

function toPercentInputs(rates: TaxRates): TaxRateInputs {
    const toPercent = (rate: number): string => String(round(rate * 100, 4));

    return {
        federalOrdinary: toPercent(rates.federalOrdinary),
        federalLongTerm: toPercent(rates.federalLongTerm),
        state: toPercent(rates.state),
        local: toPercent(rates.local),
    };
}

/** The typed rates as fractions, unless any is blank or outside 0 to 100. */
function parsePercentInputs(inputs: TaxRateInputs): TaxRates | undefined {
    const toRate = (percent: string): number => {
        // `Number('')` is 0, which would save a cleared field as no tax.
        const value = String(percent).trim() === '' ? NaN : Number(percent);

        return value >= 0 && value <= 100 ? value / 100 : NaN;
    };
    const rates = {
        federalOrdinary: toRate(inputs.federalOrdinary),
        federalLongTerm: toRate(inputs.federalLongTerm),
        state: toRate(inputs.state),
        local: toRate(inputs.local),
    };

    return hasAllValues(rates) ? rates : undefined;
}

export { TAX_RATE_FIELDS, describeTaxRates, parsePercentInputs, toPercentInputs };
export type { TaxRateInputs };
