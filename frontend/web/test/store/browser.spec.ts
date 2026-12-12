import { parsePurchase } from '@fife/core';
import { beforeEach, describe, expect, test } from 'vitest';

import { clearCache } from '@/api/cache';
import { BROWSER_LOTS_KEY, browserStore } from '@/store/browser';

const PLAN = { name: 'Nike ESPP', symbol: 'NKE', discountRate: 0.15, lookback: true };

const PURCHASE = parsePurchase({
    grantDate: '2023-04-01',
    purchaseDate: '2023-09-30',
    offerStartPrice: '100',
    offerEndPrice: '110',
    purchasePrice: '85',
    shares: '10',
});
const LOT = { ...PURCHASE, planId: 'plan-1' };

beforeEach(() => localStorage.clear());

describe('browserStore', () => {
    test('should start empty', async () => {
        expect(await browserStore().listLots()).toEqual([]);
    });

    test('should keep lots, each with its own id, until removed', async () => {
        await browserStore().createLots([LOT, LOT]);

        const [first, second] = await browserStore().listLots();

        expect(first).toEqual({ ...LOT, id: first!.id, sales: [] });
        expect(first!.id).not.toBe(second!.id);

        await browserStore().removeLot(first!.id);

        expect(await browserStore().listLots()).toEqual([second]);
    });

    test('should clear every lot', async () => {
        await browserStore().createLots([LOT]);

        await browserStore().clear();

        expect(await browserStore().listLots()).toEqual([]);
    });

    test('should survive the cache being cleared at sign-out', async () => {
        await browserStore().createLots([LOT]);

        clearCache();

        expect(await browserStore().listLots()).toHaveLength(1);
    });

    test('should give lots saved before any plan to the first one only', async () => {
        const unlinked = { id: 'old', grantDate: '2023-04-01', purchaseDate: '2023-09-30' };
        localStorage.setItem(BROWSER_LOTS_KEY, JSON.stringify([unlinked]));

        await browserStore().createPlan(PLAN);
        await browserStore().createPlan({ ...PLAN, name: 'Other' });

        const [first] = await browserStore().listPlans();
        const [lot] = await browserStore().listLots();
        expect(lot!.planId).toBe(first!.id);
    });

    test('should edit a plan and refuse to delete one that has lots', async () => {
        await browserStore().createPlan(PLAN);
        const [plan] = await browserStore().listPlans();
        await browserStore().createLots([{ ...LOT, planId: plan!.id }]);

        await browserStore().updatePlan(plan!.id, { ...PLAN, discountRate: 0.1 });
        await expect(browserStore().removePlan(plan!.id)).rejects.toThrow('has lots');

        expect(await browserStore().listPlans()).toEqual([
            { ...PLAN, id: plan!.id, discountRate: 0.1 },
        ]);

        const [lot] = await browserStore().listLots();
        await browserStore().removeLot(lot!.id);
        await browserStore().removePlan(plan!.id);

        expect(await browserStore().listPlans()).toEqual([]);
    });

    test('should clear plans too, and keep them at sign-out', async () => {
        await browserStore().createPlan(PLAN);

        clearCache();
        expect(await browserStore().listPlans()).toHaveLength(1);

        await browserStore().clear();
        expect(await browserStore().listPlans()).toEqual([]);
    });

    test.each(['not json', '{}'])(
        'should refuse to overwrite stored data it cannot read: %s',
        async (stored) => {
            localStorage.setItem(BROWSER_LOTS_KEY, stored);

            await expect(browserStore().listLots()).rejects.toThrow();
            await expect(browserStore().createLots([LOT])).rejects.toThrow();
            expect(localStorage.getItem(BROWSER_LOTS_KEY)).toBe(stored);
        },
    );
});
