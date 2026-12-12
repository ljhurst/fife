import { parseLot } from '@fife/core';
import { describe, expect, test } from 'vitest';

import { previewImport } from '@/pages/work/_espp.import';

const ROW = {
    grantDate: '2023-04-01',
    purchaseDate: '2023-09-30',
    offerStartPrice: '100',
    offerEndPrice: '110',
    purchasePrice: '85',
    shares: '10',
};

describe('previewImport', () => {
    test('should separate new, already saved and unreadable rows', () => {
        const saved = [parseLot({ id: 'a', ...ROW })];
        const fresh = { ...ROW, shares: '11' };

        const preview = previewImport([ROW, fresh, { ...ROW, purchasePrice: '' }], saved);

        expect(preview.lots).toHaveLength(1);
        expect(preview.lots[0]!.shares).toBe(11);
        expect(preview.duplicates).toBe(1);
        expect(preview.unreadableLines).toEqual([4]);
    });

    test('should keep matching rows within one file', () => {
        expect(previewImport([ROW, ROW], []).lots).toHaveLength(2);
    });
});
