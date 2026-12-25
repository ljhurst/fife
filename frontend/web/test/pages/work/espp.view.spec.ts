import { DEFAULT_TAX_RATES, parseLot, type ESPPLot, type ESPPPlan } from '@fife/core';
import { describe, expect, test } from 'vitest';

import {
    convertLotsToUIState,
    convertSalesToUIState,
    type ESPPTaxesUI,
} from '@/pages/work/_espp.view';

const LOT: ESPPLot = parseLot({
    id: '1',
    grantDate: '2023-04-01',
    purchaseDate: '2023-09-30',
    offerStartPrice: '100',
    offerEndPrice: '110',
    purchasePrice: '85',
    shares: '100',
    planId: 'nke',
});

const PLAN: ESPPPlan = {
    id: 'nke',
    name: 'Nike ESPP',
    symbol: 'NKE',
    discountRate: 0.15,
    lookback: true,
};

function stcgTaxesAt(marketPrice: number): ESPPTaxesUI {
    return convertLotsToUIState([LOT], [PLAN], { NKE: String(marketPrice) }, DEFAULT_TAX_RATES)[0]!
        .dispositions!.disqualifyingSTCG.taxes;
}

describe('convertLotsToUIState', () => {
    test('should keep the carried forward loss out of the line items', () => {
        const taxes = stcgTaxesAt(60);

        expect(taxes.details).toEqual([
            { label: 'Federal Ordinary Income', amount: '$600.00' },
            { label: 'Federal STCG', amount: '-$720.00' },
        ]);
        expect(taxes.lossCarryforward).toBe('$2,000.00');
    });

    test('should have no carried forward amount without a large loss', () => {
        expect(stcgTaxesAt(100).lossCarryforward).toBeUndefined();
    });
});

describe('convertLotsToUIState with state and local rates', () => {
    test('should show federal, state and local tax separately', () => {
        const rates = { ...DEFAULT_TAX_RATES, state: 0.09, local: 0.01 };

        const rows = convertLotsToUIState([LOT], [PLAN], { NKE: '110' }, rates);

        expect(rows[0]!.dispositions!.disqualifyingSTCG.taxes.details).toEqual([
            { label: 'Federal Ordinary Income', amount: '$600.00' },
            { label: 'State', amount: '$225.00' },
            { label: 'Local', amount: '$25.00' },
        ]);
    });
});

describe('convertLotsToUIState without a price', () => {
    test('should show the discount and no outcomes', () => {
        const [row] = convertLotsToUIState([LOT], [PLAN], {}, DEFAULT_TAX_RATES);

        expect(row!.gains.discountAmount).toBe('$2,500.00');
        expect(row!.gains.total).toBeUndefined();
        expect(row!.dispositions).toBeUndefined();
    });
});

describe('convertLotsToUIState with plans', () => {
    test('should use the price and discount of each lot plan', () => {
        const other: ESPPPlan = { ...PLAN, id: 'abc', symbol: 'ABC', discountRate: 0.1 };
        const lots = [LOT, { ...LOT, id: '2', planId: 'abc' }];

        const rows = convertLotsToUIState(
            lots,
            [PLAN, other],
            { NKE: '100', ABC: '60' },
            DEFAULT_TAX_RATES,
        );
        const [nke, abc] = ['1', '2'].map((id) => rows.find((row) => row.id === id)!);

        expect([nke!.symbol, abc!.symbol]).toEqual(['NKE', 'ABC']);
        expect(nke!.gains.total).toBe('$1,500.00');
        expect(abc!.gains.total).toBe('-$2,500.00');
        expect(nke!.dispositions!.qualifying.taxes).not.toEqual(
            abc!.dispositions!.qualifying.taxes,
        );
    });

    test('should leave a lot without a plan untaxed', () => {
        const [row] = convertLotsToUIState(
            [{ ...LOT, planId: 'gone' }],
            [PLAN],
            { NKE: '100' },
            DEFAULT_TAX_RATES,
        );

        expect(row!.symbol).toBe('');
        expect(row!.dispositions).toBeUndefined();
    });
});

describe('convertSalesToUIState', () => {
    test('should build a row for each sale with its outcome', () => {
        const sale = { id: 's', date: new Date('2025-04-02'), price: 120, shares: 10 };

        const rows = convertSalesToUIState([{ ...LOT, sales: [sale] }], [PLAN], DEFAULT_TAX_RATES);

        expect(rows).toHaveLength(1);
        expect(rows[0]).toMatchObject({
            date: '2025-04-02',
            purchase: { purchaseDate: '2023-09-30', purchasePrice: '$85.00' },
            gains: { total: '$350.00' },
            disposition: { name: 'Qualifying Disposition', taxes: { total: '$66.00' } },
        });
    });
});
