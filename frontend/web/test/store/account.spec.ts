import { parsePurchase } from '@fife/core';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { accountStore } from '@/store/account';

const api = vi.hoisted(() => ({ list: vi.fn(), create: vi.fn(), remove: vi.fn() }));
const planApi = vi.hoisted(() => ({
    list: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
}));

vi.mock('@/api/resources/espp-lot', () => api);
vi.mock('@/api/resources/espp-plan', () => planApi);

const LOT = {
    ...parsePurchase({
        grantDate: '2023-04-01',
        purchaseDate: '2023-09-30',
        offerStartPrice: '100',
        offerEndPrice: '110',
        purchasePrice: '85',
        shares: '10',
    }),
    planId: 'plan1',
};

beforeEach(() => vi.resetAllMocks());

describe('accountStore', () => {
    test('should stop creating at the first failure', async () => {
        api.create.mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error('down'));

        await expect(accountStore().createLots([LOT, LOT, LOT])).rejects.toThrow('down');

        expect(api.create).toHaveBeenCalledTimes(2);
    });
});
