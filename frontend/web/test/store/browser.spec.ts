import { parseNewLot } from '@fife/core';
import { beforeEach, describe, expect, test } from 'vitest';

import { clearCache } from '@/api/cache';
import { BROWSER_LOTS_KEY, browserStore } from '@/store/browser';

const LOT = parseNewLot({
    grantDate: '2023-04-01',
    purchaseDate: '2023-09-30',
    offerStartPrice: '100',
    offerEndPrice: '110',
    purchasePrice: '85',
    shares: '10',
});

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
