import { parsePurchase } from '@fife/core';
import { describe, it, expect, vi, afterEach } from 'vitest';

import { create, list, remove } from '@/api/resources/espp-lot';
import { API_URL } from '@/constants';

const BODY = {
    grantDate: '2023-01-01',
    purchaseDate: '2023-06-30',
    offerStartPrice: 150,
    offerEndPrice: 160,
    purchasePrice: 136,
    shares: 10,
};
const LOT = { ...parsePurchase(BODY), planId: 'plan-1' };

function stubFetch(json: unknown = undefined): ReturnType<typeof vi.fn> {
    const fetched = vi.fn().mockResolvedValue({ ok: true, json: async () => json });
    vi.stubGlobal('fetch', fetched);

    return fetched;
}

afterEach(() => vi.unstubAllGlobals());

describe('espp-lot', () => {
    it('should fetch parsed lots every time', async () => {
        const fetched = stubFetch([{ id: 'lot-1', planId: 'plan-1', ...BODY }]);

        expect(await list()).toEqual([{ id: 'lot-1', ...LOT, sales: [] }]);
        await list();

        expect(fetched).toHaveBeenCalledTimes(2);
        expect(fetched).toHaveBeenCalledWith(`${API_URL}/user/espp-lot`, {
            method: 'GET',
            headers: {},
        });
    });

    it('should send a new lot with plain dates, numbers and its plan', async () => {
        const fetched = stubFetch();

        await create(LOT);

        expect(fetched).toHaveBeenCalledWith(`${API_URL}/espp/lot`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ ...BODY, planId: 'plan-1' }),
        });
    });

    it('should delete a lot', async () => {
        const fetched = stubFetch();

        await remove('lot-1');

        expect(fetched).toHaveBeenCalledWith(`${API_URL}/espp/lot/lot-1`, {
            method: 'DELETE',
            headers: {},
        });
    });
});
