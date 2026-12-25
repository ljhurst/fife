import { describe, expect, test } from 'vitest';

import {
    DEFAULT_TAX_RATES,
    ESPPDispositionName,
    ESPPTaxOutcome,
    calculateSaleOutcome,
    calculateScenario,
    parseLot,
} from '#/index.ts';
import type { ESPPDispositions, ESPPPlanTerms, TaxRates } from '#/index.ts';

const TERMS: ESPPPlanTerms = { discountRate: 0.15 };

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

function dispositionsAt(
    marketPrice: number,
    shares: string,
    rates: TaxRates = DEFAULT_TAX_RATES,
): ESPPDispositions {
    return calculateScenario(parseLot({ ...LOSS_PURCHASE, shares }), TERMS, marketPrice, rates)
        .dispositions;
}

function dispositionNameForSaleOn(date: string): ESPPDispositionName {
    const sale = { id: 's', date: new Date(date), price: 120, shares: 10 };

    return calculateSaleOutcome(parseLot(LOSS_PURCHASE), TERMS, sale, DEFAULT_TAX_RATES).disposition
        .name;
}

describe('espp-calculations', () => {
    describe('calculateScenario', () => {
        test(
            'should calculate cases where offering start price is less than offering end price' +
                ' and market price is flat',
            async () => {
                const lot = parseLot(MOCK_ESPP_PURCHASES[0]!);

                const marketPrice = lot.offerEndPrice;

                const { gains, dispositions } = calculateScenario(
                    lot,
                    TERMS,
                    marketPrice,
                    DEFAULT_TAX_RATES,
                );

                expect(gains.discountAmount).toBeCloseTo(4773.42, 2);
                expect(gains.market).toBe(0);
                expect(dispositions.disqualifyingSTCG.taxes.total).toBeCloseTo(1145.62, 2);
                expect(dispositions.disqualifyingSTCG.outcome).toBe(ESPPTaxOutcome.BETTER);
                expect(dispositions.disqualifyingLTCG.taxes.total).toBeCloseTo(1145.62, 2);
                expect(dispositions.disqualifyingLTCG.outcome).toBe(ESPPTaxOutcome.BETTER);
                expect(dispositions.qualifying.taxes.total).toBeCloseTo(824.33, 2);
                expect(dispositions.qualifying.outcome).toBe(ESPPTaxOutcome.BEST);
            },
        );

        test(
            'should calculate cases where offering start price is less than offering end price' +
                ' and market price is up',
            async () => {
                const lot = parseLot(MOCK_ESPP_PURCHASES[0]!);

                const marketPrice = lot.offerEndPrice + 5;

                const { gains, dispositions } = calculateScenario(
                    lot,
                    TERMS,
                    marketPrice,
                    DEFAULT_TAX_RATES,
                );

                expect(gains.discountAmount).toBeCloseTo(4773.42, 2);
                expect(gains.market).toBeCloseTo(482.65, 2);
                expect(dispositions.disqualifyingSTCG.taxes.total).toBeCloseTo(1261.46, 2);
                expect(dispositions.disqualifyingSTCG.outcome).toBe(ESPPTaxOutcome.GOOD);
                expect(dispositions.disqualifyingLTCG.taxes.total).toBeCloseTo(1218.02, 2);
                expect(dispositions.disqualifyingLTCG.outcome).toBe(ESPPTaxOutcome.BETTER);
                expect(dispositions.qualifying.taxes.total).toBeCloseTo(896.73, 2);
                expect(dispositions.qualifying.outcome).toBe(ESPPTaxOutcome.BEST);
            },
        );

        test(
            'should calculate cases where offering start price is less than offering end price' +
                ' and market price is down',
            async () => {
                const lot = parseLot(MOCK_ESPP_PURCHASES[0]!);

                const marketPrice = lot.offerEndPrice - 10;

                const { gains, dispositions } = calculateScenario(
                    lot,
                    TERMS,
                    marketPrice,
                    DEFAULT_TAX_RATES,
                );

                expect(gains.discountAmount).toBeCloseTo(4773.42, 2);
                expect(gains.market).toBeCloseTo(-965.3, 2);
                expect(dispositions.disqualifyingSTCG.taxes.total).toBeCloseTo(913.95, 2);
                expect(dispositions.disqualifyingSTCG.outcome).toBe(ESPPTaxOutcome.BETTER);
                expect(dispositions.disqualifyingLTCG.taxes.total).toBeCloseTo(913.95, 2);
                expect(dispositions.disqualifyingLTCG.outcome).toBe(ESPPTaxOutcome.BETTER);
                expect(dispositions.qualifying.taxes.total).toBeCloseTo(679.54, 2);
                expect(dispositions.qualifying.outcome).toBe(ESPPTaxOutcome.BEST);
            },
        );

        test(
            'should calculate cases where offering start price is greater than offering end price' +
                ' and market price is flat',
            async () => {
                const lot = parseLot(MOCK_ESPP_PURCHASES[1]!);

                const marketPrice = lot.offerEndPrice;

                const { gains, dispositions } = calculateScenario(
                    lot,
                    TERMS,
                    marketPrice,
                    DEFAULT_TAX_RATES,
                );

                expect(gains.discountAmount).toBeCloseTo(1426.57, 2);
                expect(gains.market).toBe(0);
                expect(dispositions.disqualifyingSTCG.taxes.total).toBeCloseTo(342.38, 2);
                expect(dispositions.disqualifyingSTCG.outcome).toBe(ESPPTaxOutcome.BEST);
                expect(dispositions.disqualifyingLTCG.taxes.total).toBeCloseTo(342.38, 2);
                expect(dispositions.disqualifyingLTCG.outcome).toBe(ESPPTaxOutcome.BEST);
                expect(dispositions.qualifying.taxes.total).toBeCloseTo(342.38, 2);
                expect(dispositions.qualifying.outcome).toBe(ESPPTaxOutcome.BEST);
            },
        );

        test(
            'should calculate cases where offering start price is greater than offering end price' +
                ' and market price is up',
            () => {
                const lot = parseLot(MOCK_ESPP_PURCHASES[1]!);

                const marketPrice = 70.0;

                const { gains, dispositions } = calculateScenario(
                    lot,
                    TERMS,
                    marketPrice,
                    DEFAULT_TAX_RATES,
                );

                expect(gains.discountAmount).toBeCloseTo(1426.57, 2);
                expect(gains.market).toBeCloseTo(977.02, 2);
                expect(dispositions.disqualifyingSTCG.taxes.total).toBeCloseTo(576.86, 2);
                expect(dispositions.disqualifyingSTCG.outcome).toBe(ESPPTaxOutcome.GOOD);
                expect(dispositions.disqualifyingLTCG.taxes.total).toBeCloseTo(488.93, 2);
                expect(dispositions.disqualifyingLTCG.outcome).toBe(ESPPTaxOutcome.BEST);
                expect(dispositions.qualifying.taxes.total).toBeCloseTo(540.85, 2);
                expect(dispositions.qualifying.outcome).toBe(ESPPTaxOutcome.BETTER);
            },
        );

        test(
            'should calculate cases where offering start price is greater than offering end price' +
                ' and market price is down',
            () => {
                const lot = parseLot(MOCK_ESPP_PURCHASES[1]!);

                const marketPrice = lot.offerEndPrice - 5;

                const { gains, dispositions } = calculateScenario(
                    lot,
                    TERMS,
                    marketPrice,
                    DEFAULT_TAX_RATES,
                );

                expect(gains.discountAmount).toBeCloseTo(1426.57, 2);
                expect(gains.market).toBeCloseTo(-749.25, 2);
                expect(dispositions.disqualifyingSTCG.taxes.total).toBeCloseTo(162.56, 2);
                expect(dispositions.disqualifyingSTCG.outcome).toBe(ESPPTaxOutcome.BEST);
                expect(dispositions.disqualifyingLTCG.taxes.total).toBeCloseTo(162.56, 2);
                expect(dispositions.disqualifyingLTCG.outcome).toBe(ESPPTaxOutcome.BEST);
                expect(dispositions.qualifying.taxes.total).toBeCloseTo(162.56, 2);
                expect(dispositions.qualifying.outcome).toBe(ESPPTaxOutcome.BEST);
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

    describe('state and local tax', () => {
        const rates = { federalOrdinary: 0.32, federalLongTerm: 0.15, state: 0.09, local: 0.01 };

        test('should tax all ESPP income and gains at the state and local rates', () => {
            // $250 of discount and $100 of market gain on 10 shares.
            const { disqualifyingLTCG } = dispositionsAt(120, '10', rates);

            expect(disqualifyingLTCG.taxes.ordinaryIncome).toBeCloseTo(80, 2);
            expect(disqualifyingLTCG.taxes.ltcg).toBeCloseTo(15, 2);
            expect(disqualifyingLTCG.taxes.state).toBeCloseTo(31.5, 2);
            expect(disqualifyingLTCG.taxes.local).toBeCloseTo(3.5, 2);
            expect(disqualifyingLTCG.taxes.total).toBeCloseTo(130, 2);
        });

        test('should let a capped capital loss reduce state and local tax', () => {
            // $2,500 of discount and a $5,000 loss, of which $3,000 counts.
            const { taxes } = dispositionsAt(60, '100', rates).disqualifyingSTCG;

            expect(taxes.stcg).toBeCloseTo(-960, 2);
            expect(taxes.ordinaryIncome).toBeCloseTo(800, 2);
            expect(taxes.state).toBeCloseTo(-45, 2);
            expect(taxes.local).toBeCloseTo(-5, 2);
            expect(taxes.total).toBeCloseTo(-210, 2);
        });
    });

    describe('calculateSaleOutcome', () => {
        test('should split the gain on the shares sold', () => {
            const sale = { id: 's', date: new Date('2025-04-02'), price: 120, shares: 4 };

            const { gains } = calculateSaleOutcome(
                parseLot(LOSS_PURCHASE),
                TERMS,
                sale,
                DEFAULT_TAX_RATES,
            );

            expect(gains).toEqual({ discountAmount: 100, market: 40, total: 140 });
        });

        test.each([
            ['2024-09-30', ESPPDispositionName.DISQUALIFYING_STCG],
            ['2024-10-01', ESPPDispositionName.DISQUALIFYING_LTCG],
            ['2025-04-01', ESPPDispositionName.DISQUALIFYING_LTCG],
            ['2025-04-02', ESPPDispositionName.QUALIFYING],
        ])('should classify a sale on %s as %s', (date, expected) => {
            expect(dispositionNameForSaleOn(date)).toBe(expected);
        });
    });

    describe('plan terms', () => {
        const BOUGHT_AFTER_A_RISE = { ...LOSS_PURCHASE, purchasePrice: '93.5' };
        const BOUGHT_AFTER_A_FALL = {
            ...LOSS_PURCHASE,
            offerEndPrice: '60',
            purchasePrice: '51',
        };

        function summarize(dispositions: ESPPDispositions): [number, ESPPTaxOutcome][] {
            const { disqualifyingSTCG, disqualifyingLTCG, qualifying } = dispositions;

            return [disqualifyingSTCG, disqualifyingLTCG, qualifying].map(({ taxes, outcome }) => [
                Math.round(taxes.total * 100) / 100,
                outcome,
            ]);
        }

        test('should tax a qualifying sale at the discount given', () => {
            const terms = { discountRate: 0.1 };

            const { dispositions } = calculateScenario(
                parseLot(LOSS_PURCHASE),
                terms,
                120,
                DEFAULT_TAX_RATES,
            );

            expect(dispositions.qualifying.taxes.total).toBeCloseTo(61.5, 2);
        });

        test.each([
            [
                'the price rose over the offering',
                BOUGHT_AFTER_A_RISE,
                120,
                [
                    [63.6, ESPPTaxOutcome.GOOD],
                    [54.6, ESPPTaxOutcome.BETTER],
                    [53.25, ESPPTaxOutcome.BEST],
                ],
            ],
            [
                'the price fell over the offering',
                BOUGHT_AFTER_A_FALL,
                120,
                [
                    [165.6, ESPPTaxOutcome.GOOD],
                    [111.6, ESPPTaxOutcome.BEST],
                    [117, ESPPTaxOutcome.BETTER],
                ],
            ],
            [
                'two sales tax the same',
                BOUGHT_AFTER_A_RISE,
                109,
                [
                    [37.2, ESPPTaxOutcome.BETTER],
                    [37.2, ESPPTaxOutcome.BETTER],
                    [36.75, ESPPTaxOutcome.BEST],
                ],
            ],
            [
                'all three tax the same',
                BOUGHT_AFTER_A_RISE,
                105,
                [
                    [27.6, ESPPTaxOutcome.BEST],
                    [27.6, ESPPTaxOutcome.BEST],
                    [27.6, ESPPTaxOutcome.BEST],
                ],
            ],
            [
                'a loss passes the $3,000 offset',
                { ...LOSS_PURCHASE, shares: '100' },
                60,
                [
                    [-120, ESPPTaxOutcome.BETTER],
                    [-120, ESPPTaxOutcome.BETTER],
                    [-600, ESPPTaxOutcome.BEST],
                ],
            ],
            [
                'the price was flat over the offering',
                { ...LOSS_PURCHASE, offerEndPrice: '100' },
                120,
                [
                    [84, ESPPTaxOutcome.BETTER],
                    [66, ESPPTaxOutcome.BEST],
                    [66, ESPPTaxOutcome.BEST],
                ],
            ],
        ])('should rank outcomes by tax when %s', (_, record, marketPrice, expected) => {
            const scenario = calculateScenario(
                parseLot(record),
                TERMS,
                marketPrice,
                DEFAULT_TAX_RATES,
            );

            expect(summarize(scenario.dispositions)).toEqual(expected);
        });

        test.each([
            ['2024-01-02', ESPPTaxOutcome.GOOD],
            ['2024-10-01', ESPPTaxOutcome.BEST],
            ['2025-04-02', ESPPTaxOutcome.BETTER],
        ])('should rank a sale on %s against the other holding periods', (date, expected) => {
            const sale = { id: 's', date: new Date(date), price: 120, shares: 10 };

            const { disposition } = calculateSaleOutcome(
                parseLot(BOUGHT_AFTER_A_FALL),
                TERMS,
                sale,
                DEFAULT_TAX_RATES,
            );

            expect(disposition.outcome).toBe(expected);
        });
    });

    describe('calculateScenario independence', () => {
        test('should leave an earlier result and the lot unchanged', () => {
            const lot = parseLot(LOSS_PURCHASE);

            const at120 = calculateScenario(lot, TERMS, 120, DEFAULT_TAX_RATES);
            calculateScenario(lot, TERMS, 70, DEFAULT_TAX_RATES);

            expect(at120.dispositions.qualifying.taxes.total).toBeCloseTo(66, 2);
            expect(lot).toEqual(parseLot(LOSS_PURCHASE));
        });
    });
});
