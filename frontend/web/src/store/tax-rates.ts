import { DEFAULT_TAX_RATES, type TaxRates } from '@fife/core';

import { get, UserNotFoundError } from '@/api/resources/user';
import type { CurrentUser } from '@/auth';

const TaxRatesSource = {
    SAVED: 'saved',
    DEFAULT: 'default',
    UNAVAILABLE: 'unavailable',
} as const;

type TaxRatesSource = (typeof TaxRatesSource)[keyof typeof TaxRatesSource];

interface LoadedTaxRates {
    rates: TaxRates;
    source: TaxRatesSource;
}

/** The user's saved rates, or the defaults and why they are being used. */
async function loadTaxRates(user: CurrentUser | null): Promise<LoadedTaxRates> {
    const defaults = { rates: DEFAULT_TAX_RATES, source: TaxRatesSource.DEFAULT };

    if (!user) {
        return defaults;
    }

    try {
        const { settings } = await get(user.id);

        return settings.tax ? { rates: settings.tax, source: TaxRatesSource.SAVED } : defaults;
    } catch (error) {
        if (error instanceof UserNotFoundError) {
            return defaults;
        }

        console.error('Error loading tax rates:', error);

        return { rates: DEFAULT_TAX_RATES, source: TaxRatesSource.UNAVAILABLE };
    }
}

export { loadTaxRates, TaxRatesSource };
export type { LoadedTaxRates };
