import { parseNewLot } from '@fife/core';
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

const LOT = parseNewLot({
    grantDate: '2023-04-01',
    purchaseDate: '2023-09-30',
    offerStartPrice: '100',
    offerEndPrice: '110',
    purchasePrice: '85',
    shares: '10',
});

beforeEach(() => vi.resetAllMocks());

describe('accountStore', () => {
    test('should read and remove the lots of one user', async () => {
        api.list.mockResolvedValue([]);

        await accountStore('user123').listLots();
        await accountStore('user123').removeLot('lot1');

        expect(api.list).toHaveBeenCalledWith('user123');
        expect(api.remove).toHaveBeenCalledWith('user123', 'lot1');
    });

    test('should save plans for one user', async () => {
        const plan = { name: 'Nike', symbol: 'NKE', discountRate: 0.15, lookback: true };

        await accountStore('user123').createPlan(plan);
        await accountStore('user123').updatePlan('plan1', plan);
        await accountStore('user123').removePlan('plan1');

        expect(planApi.create).toHaveBeenCalledWith('user123', plan);
        expect(planApi.update).toHaveBeenCalledWith('user123', 'plan1', plan);
        expect(planApi.remove).toHaveBeenCalledWith('user123', 'plan1');
    });

    test('should stop creating at the first failure', async () => {
        api.create.mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error('down'));

        await expect(accountStore('user123').createLots([LOT, LOT, LOT])).rejects.toThrow('down');

        expect(api.create).toHaveBeenCalledTimes(2);
    });
});
