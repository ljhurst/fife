import { DEFAULT_TAX_RATES } from '@fife/core';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { UserNotFoundError } from '@/api/resources/user';
import { loadTaxRates } from '@/store/tax-rates';

const get = vi.hoisted(() => vi.fn());

vi.mock('@/api/resources/user', async (importOriginal) => ({
    ...(await importOriginal<object>()),
    get,
}));

const USER = { id: 'user123' } as Parameters<typeof loadTaxRates>[0];
const SAVED = { federalOrdinary: 0.32, federalLongTerm: 0.2, state: 0.09, local: 0.01 };

beforeEach(() => {
    get.mockReset();
});

describe('loadTaxRates', () => {
    test('should use the saved rates', async () => {
        get.mockResolvedValue({ settings: { tax: SAVED } });

        expect(await loadTaxRates(USER)).toEqual({ rates: SAVED, source: 'saved' });
    });

    test.each([
        ['nothing is saved', (): void => void get.mockResolvedValue({ settings: {} })],
        ['there is no record', (): void => void get.mockRejectedValue(new UserNotFoundError('u'))],
    ])('should use the defaults when %s', async (_, arrange) => {
        arrange();

        expect(await loadTaxRates(USER)).toEqual({ rates: DEFAULT_TAX_RATES, source: 'default' });
    });

    test('should use the defaults for a signed-out visitor', async () => {
        expect((await loadTaxRates(null)).source).toBe('default');
        expect(get).not.toHaveBeenCalled();
    });

    test('should report rates that could not be loaded', async () => {
        get.mockRejectedValue(new Error('offline'));

        expect((await loadTaxRates(USER)).source).toBe('unavailable');
    });
});
