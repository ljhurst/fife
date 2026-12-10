import { describe, expect, test } from 'vitest';

import { ESPPDispositionName } from '@/domain/espp/espp-disposition-name';
import { ESPPTaxOutcome } from '@/domain/espp/espp-tax-outcome';
import {
    loadESPPPurchasesTaxes,
    updateMarketDependentValues,
    clearMarketDependentValues,
    createESPPSaleTaxes,
} from '@/utils/espp-calculations';
import type { ESPPDispositions, ESPPPurchaseTaxes } from '@/utils/espp-calculations';

const MOCK_ESPP_PURCHASES = [
    {
        id: '1',
        grantDate: '2022-10-01',
        purchaseDate: '2023-03-31',
        offerStartPrice: '83.12',
        offerEndPrice: '120.1',
        purchasePrice: '70.65',
        shares: '96.5303',
    },
    {
        id: '2',
        grantDate: '2024-10-01',
        purchaseDate: '2025-03-31',
        offerStartPrice: '89.13',
        offerEndPrice: '63.48',
        purchasePrice: '53.96',
        shares: '149.85',
    },
];

const LOSS_PURCHASE = {
    id: '3',
    grantDate: '2023-04-01',
    purchaseDate: '2023-09-30',
    offerStartPrice: '100',
    offerEndPrice: '110',
    purchasePrice: '85',
    shares: '10',
};

function dispositionsAt(marketPrice: number, shares: string): ESPPDispositions {
    const { purchases } = loadESPPPurchasesTaxes([{ ...LOSS_PURCHASE, shares }]);
    const [purchase] = updateMarketDependentValues(purchases, marketPrice);

    return guardPurchaseTaxTestObject(purchase).dispositions!;
}

function dispositionNameForSaleOn(date: string): ESPPDispositionName {
    const purchase = guardPurchaseTaxTestObject(
        loadESPPPurchasesTaxes([LOSS_PURCHASE]).purchases[0],
    );
    purchase.sales = [{ id: 's', date: new Date(date), price: 120, shares: 10 }];

    return createESPPSaleTaxes(purchase)[0]!.disposition.name;
}

function guardPurchaseTaxTestObject(
    testPurchase: ESPPPurchaseTaxes | undefined,
): ESPPPurchaseTaxes {
    if (!testPurchase || !testPurchase.offerEndPrice) {
        throw new Error('Data needed for test is not available');
    }

    return testPurchase;
}

describe('espp-calculations', () => {
    describe('updateMarketDependentValues', () => {
        test(
            'should calculate cases where offering start price is less than offering end price' +
                ' and market price is flat',
            async () => {
                const purchasesTaxes = loadESPPPurchasesTaxes(MOCK_ESPP_PURCHASES).purchases;
                const testPurchase = guardPurchaseTaxTestObject(purchasesTaxes[0]);

                const marketPrice = testPurchase.offerEndPrice;

                updateMarketDependentValues(purchasesTaxes, marketPrice);

                if (!testPurchase.dispositions) {
                    throw new Error('Dispositions should not be undefined');
                }

                expect(testPurchase.purchaseMarketPrice).toBe(testPurchase.offerStartPrice);
                expect(testPurchase.gains.discountAmount).toBeCloseTo(4773.42, 2);
                expect(testPurchase.gains.market).toBe(0);
                expect(testPurchase.dispositions.disqualifyingSTCG.taxes.total).toBeCloseTo(
                    1145.62,
                    2,
                );
                expect(testPurchase.dispositions.disqualifyingSTCG.outcome).toBe(
                    ESPPTaxOutcome.BETTER,
                );
                expect(testPurchase.dispositions.disqualifyingLTCG.taxes.total).toBeCloseTo(
                    1145.62,
                    2,
                );
                expect(testPurchase.dispositions.disqualifyingLTCG.outcome).toBe(
                    ESPPTaxOutcome.BETTER,
                );
                expect(testPurchase.dispositions.qualifying.taxes.total).toBeCloseTo(824.33, 2);
                expect(testPurchase.dispositions.qualifying.outcome).toBe(ESPPTaxOutcome.BEST);
            },
        );

        test(
            'should calculate cases where offering start price is less than offering end price' +
                ' and market price is up',
            async () => {
                const purchasesTaxes = loadESPPPurchasesTaxes(MOCK_ESPP_PURCHASES).purchases;
                const testPurchase = guardPurchaseTaxTestObject(purchasesTaxes[0]);

                const marketPrice = testPurchase.offerEndPrice + 5;

                updateMarketDependentValues(purchasesTaxes, marketPrice);

                if (!testPurchase.dispositions) {
                    throw new Error('Dispositions should not be undefined');
                }

                expect(testPurchase.purchaseMarketPrice).toBe(testPurchase.offerStartPrice);
                expect(testPurchase.gains.discountAmount).toBeCloseTo(4773.42, 2);
                expect(testPurchase.gains.market).toBeCloseTo(482.65, 2);
                expect(testPurchase.dispositions.disqualifyingSTCG.taxes.total).toBeCloseTo(
                    1261.46,
                    2,
                );
                expect(testPurchase.dispositions.disqualifyingSTCG.outcome).toBe(
                    ESPPTaxOutcome.GOOD,
                );
                expect(testPurchase.dispositions.disqualifyingLTCG.taxes.total).toBeCloseTo(
                    1218.02,
                    2,
                );
                expect(testPurchase.dispositions.disqualifyingLTCG.outcome).toBe(
                    ESPPTaxOutcome.BETTER,
                );
                expect(testPurchase.dispositions.qualifying.taxes.total).toBeCloseTo(896.73, 2);
                expect(testPurchase.dispositions.qualifying.outcome).toBe(ESPPTaxOutcome.BEST);
            },
        );

        test(
            'should calculate cases where offering start price is less than offering end price' +
                ' and market price is down',
            async () => {
                const purchasesTaxes = loadESPPPurchasesTaxes(MOCK_ESPP_PURCHASES).purchases;
                const testPurchase = guardPurchaseTaxTestObject(purchasesTaxes[0]);

                const marketPrice = testPurchase.offerEndPrice - 10;

                updateMarketDependentValues(purchasesTaxes, marketPrice);

                if (!testPurchase.dispositions) {
                    throw new Error('Dispositions should not be undefined');
                }

                expect(testPurchase.purchaseMarketPrice).toBe(testPurchase.offerStartPrice);
                expect(testPurchase.gains.discountAmount).toBeCloseTo(4773.42, 2);
                expect(testPurchase.gains.market).toBeCloseTo(-965.3, 2);
                expect(testPurchase.dispositions.disqualifyingSTCG.taxes.total).toBeCloseTo(
                    913.95,
                    2,
                );
                expect(testPurchase.dispositions.disqualifyingSTCG.outcome).toBe(
                    ESPPTaxOutcome.BETTER,
                );
                expect(testPurchase.dispositions.disqualifyingLTCG.taxes.total).toBeCloseTo(
                    913.95,
                    2,
                );
                expect(testPurchase.dispositions.disqualifyingLTCG.outcome).toBe(
                    ESPPTaxOutcome.BETTER,
                );
                expect(testPurchase.dispositions.qualifying.taxes.total).toBeCloseTo(679.54, 2);
                expect(testPurchase.dispositions.qualifying.outcome).toBe(ESPPTaxOutcome.BEST);
            },
        );

        test(
            'should calculate cases where offering start price is greater than offering end price' +
                ' and market price is flat',
            async () => {
                const purchasesTaxes = loadESPPPurchasesTaxes(MOCK_ESPP_PURCHASES).purchases;
                const testPurchase = guardPurchaseTaxTestObject(purchasesTaxes[1]);

                const marketPrice = testPurchase.offerEndPrice;

                updateMarketDependentValues(purchasesTaxes, marketPrice);

                if (!testPurchase.dispositions) {
                    throw new Error('Dispositions should not be undefined');
                }

                expect(testPurchase.purchaseMarketPrice).toBe(marketPrice);
                expect(testPurchase.gains.discountAmount).toBeCloseTo(1426.57, 2);
                expect(testPurchase.gains.market).toBe(0);
                expect(testPurchase.dispositions.disqualifyingSTCG.taxes.total).toBeCloseTo(
                    342.38,
                    2,
                );
                expect(testPurchase.dispositions.disqualifyingSTCG.outcome).toBe(
                    ESPPTaxOutcome.BEST,
                );
                expect(testPurchase.dispositions.disqualifyingLTCG.taxes.total).toBeCloseTo(
                    342.38,
                    2,
                );
                expect(testPurchase.dispositions.disqualifyingLTCG.outcome).toBe(
                    ESPPTaxOutcome.BEST,
                );
                expect(testPurchase.dispositions.qualifying.taxes.total).toBeCloseTo(342.38, 2);
                expect(testPurchase.dispositions.qualifying.outcome).toBe(ESPPTaxOutcome.BEST);
            },
        );

        test(
            'should calculate cases where offering start price is greater than offering end price' +
                ' and market price is up',
            () => {
                const purchasesTaxes = loadESPPPurchasesTaxes(MOCK_ESPP_PURCHASES).purchases;
                const testPurchase = guardPurchaseTaxTestObject(purchasesTaxes[1]);

                const marketPrice = 70.0;

                updateMarketDependentValues(purchasesTaxes, marketPrice);

                if (!testPurchase.dispositions) {
                    throw new Error('Dispositions should not be undefined');
                }

                expect(testPurchase.purchaseMarketPrice).toBe(testPurchase.offerEndPrice);
                expect(testPurchase.gains.discountAmount).toBeCloseTo(1426.57, 2);
                expect(testPurchase.gains.market).toBeCloseTo(977.02, 2);
                expect(testPurchase.dispositions.disqualifyingSTCG.taxes.total).toBeCloseTo(
                    576.86,
                    2,
                );
                expect(testPurchase.dispositions.disqualifyingSTCG.outcome).toBe(
                    ESPPTaxOutcome.GOOD,
                );
                expect(testPurchase.dispositions.disqualifyingLTCG.taxes.total).toBeCloseTo(
                    488.93,
                    2,
                );
                expect(testPurchase.dispositions.disqualifyingLTCG.outcome).toBe(
                    ESPPTaxOutcome.BEST,
                );
                expect(testPurchase.dispositions.qualifying.taxes.total).toBeCloseTo(540.85, 2);
                expect(testPurchase.dispositions.qualifying.outcome).toBe(ESPPTaxOutcome.BETTER);
            },
        );

        test(
            'should calculate cases where offering start price is greater than offering end price' +
                ' and market price is down',
            () => {
                const purchasesTaxes = loadESPPPurchasesTaxes(MOCK_ESPP_PURCHASES).purchases;
                const testPurchase = guardPurchaseTaxTestObject(purchasesTaxes[1]);

                const marketPrice = testPurchase.offerEndPrice - 5;

                updateMarketDependentValues(purchasesTaxes, marketPrice);

                if (!testPurchase.dispositions) {
                    throw new Error('Dispositions should not be undefined');
                }

                expect(testPurchase.purchaseMarketPrice).toBe(testPurchase.offerEndPrice);
                expect(testPurchase.gains.discountAmount).toBeCloseTo(1426.57, 2);
                expect(testPurchase.gains.market).toBeCloseTo(-749.25, 2);
                expect(testPurchase.dispositions.disqualifyingSTCG.taxes.total).toBeCloseTo(
                    162.56,
                    2,
                );
                expect(testPurchase.dispositions.disqualifyingSTCG.outcome).toBe(
                    ESPPTaxOutcome.BEST,
                );
                expect(testPurchase.dispositions.disqualifyingLTCG.taxes.total).toBeCloseTo(
                    162.56,
                    2,
                );
                expect(testPurchase.dispositions.disqualifyingLTCG.outcome).toBe(
                    ESPPTaxOutcome.BEST,
                );
                expect(testPurchase.dispositions.qualifying.taxes.total).toBeCloseTo(162.56, 2);
                expect(testPurchase.dispositions.qualifying.outcome).toBe(ESPPTaxOutcome.BEST);
            },
        );
    });

    describe('capital losses', () => {
        test('should not report ordinary income on a qualifying loss', () => {
            const { taxes } = dispositionsAt(70, '10').qualifying;

            expect(taxes.ordinaryIncome).toBe(0);
            expect(taxes.ltcg).toBeCloseTo(-36, 2);
            expect(taxes.total).toBeCloseTo(-36, 2);
            expect(taxes.lossCarryforward).toBe(0);
        });

        test('should offset at most $3,000 of income and carry the rest forward', () => {
            const { disqualifyingSTCG, disqualifyingLTCG, qualifying } = dispositionsAt(60, '100');

            expect(disqualifyingSTCG.taxes.stcg).toBeCloseTo(-720, 2);
            expect(disqualifyingSTCG.taxes.lossCarryforward).toBeCloseTo(2000, 2);
            expect(disqualifyingLTCG.taxes.ltcg).toBeCloseTo(-720, 2);
            expect(disqualifyingLTCG.taxes.lossCarryforward).toBeCloseTo(2000, 2);
            expect(qualifying.taxes.ltcg).toBeCloseTo(-600, 2);
            expect(qualifying.taxes.lossCarryforward).toBe(0);
        });
    });

    describe('createESPPSaleTaxes', () => {
        test.each([
            ['2024-09-30', ESPPDispositionName.DISQUALIFYING_STCG],
            ['2024-10-01', ESPPDispositionName.DISQUALIFYING_LTCG],
            ['2025-04-01', ESPPDispositionName.DISQUALIFYING_LTCG],
            ['2025-04-02', ESPPDispositionName.QUALIFYING],
        ])('should classify a sale on %s as %s', (date, expected) => {
            expect(dispositionNameForSaleOn(date)).toBe(expected);
        });
    });

    describe('clearMarketDependentValues', () => {
        test('should clear market dependent values', () => {
            const purchasesTaxes = loadESPPPurchasesTaxes(MOCK_ESPP_PURCHASES).purchases;
            const testPurchase = guardPurchaseTaxTestObject(purchasesTaxes[0]);

            updateMarketDependentValues(purchasesTaxes, 100);

            expect(testPurchase.gains.market).toBeDefined();
            expect(testPurchase.dispositions).toBeDefined();

            clearMarketDependentValues(purchasesTaxes);

            expect(testPurchase.gains.market).toBeUndefined();
            expect(testPurchase.dispositions).toBeUndefined();
        });
    });
});
