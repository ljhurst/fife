import { describe, it, expect } from 'vitest';

import {
    ESPP_PURCHASE_INPUT_REQUIRED_FIELDS,
    createESPPPurchaseInput,
    parseLotInput,
    type ESPPPurchaseInput,
} from '@/pages/work/_espp.form';

describe('espp-purchase-raw', () => {
    describe('createESPPPurchaseInput', () => {
        it('should create an empty ESPPPurchaseInput object', () => {
            const result = createESPPPurchaseInput();

            expect(Object.keys(result)).toEqual(ESPP_PURCHASE_INPUT_REQUIRED_FIELDS);
        });
    });

    describe('parseLotInput', () => {
        const validPurchase: ESPPPurchaseInput = {
            grantDate: '2023-01-01',
            purchaseDate: '2023-06-30',
            offerStartPrice: '150.00',
            offerEndPrice: '160.00',
            purchasePrice: '136.00',
            shares: '10',
        };

        it('should type every value', () => {
            expect(parseLotInput(validPurchase)).toEqual({
                grantDate: new Date('2023-01-01'),
                purchaseDate: new Date('2023-06-30'),
                offerStartPrice: 150,
                offerEndPrice: 160,
                purchasePrice: 136,
                shares: 10,
            });
        });

        it.each(['', '   ', 'abc', undefined])('should reject a field of %j', (value) => {
            for (const field of ESPP_PURCHASE_INPUT_REQUIRED_FIELDS) {
                expect(parseLotInput({ ...validPurchase, [field]: value })).toBeUndefined();
            }
        });

        it.each(['0', '-1'])('should reject an amount of %s', (value) => {
            expect(parseLotInput({ ...validPurchase, shares: value })).toBeUndefined();
        });
    });
});
