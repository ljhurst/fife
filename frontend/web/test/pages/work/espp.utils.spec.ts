import { parseLot, type ESPPLot } from '@fife/core';
import { describe, expect, test } from 'vitest';

import {
    convertLotsToUIState,
    convertSalesToUIState,
    type ESPPTaxesUI,
} from '@/pages/work/_espp.utils';

const LOT: ESPPLot = parseLot({
    id: '1',
    grantDate: '2023-04-01',
    purchaseDate: '2023-09-30',
    offerStartPrice: '100',
    offerEndPrice: '110',
    purchasePrice: '85',
    shares: '100',
});

function stcgTaxesAt(marketPrice: number): ESPPTaxesUI {
    return convertLotsToUIState([LOT], marketPrice)[0]!.dispositions!.disqualifyingSTCG.taxes;
}

describe('convertLotsToUIState', () => {
    test('should keep the carried forward loss out of the line items', () => {
        const taxes = stcgTaxesAt(60);

        expect(taxes.details).toEqual([
            { label: 'Ordinary Income', amount: '$600.00' },
            { label: 'STCG', amount: '-$720.00' },
        ]);
        expect(taxes.lossCarryforward).toBe('$2,000.00');
    });

    test('should have no carried forward amount without a large loss', () => {
        expect(stcgTaxesAt(100).lossCarryforward).toBeUndefined();
    });
});

describe('convertLotsToUIState without a price', () => {
    test('should show the discount and no outcomes', () => {
        const [row] = convertLotsToUIState([LOT], undefined);

        expect(row!.gains.discountAmount).toBe('$2,500.00');
        expect(row!.gains.total).toBeUndefined();
        expect(row!.dispositions).toBeUndefined();
    });
});

describe('convertSalesToUIState', () => {
    test('should build a row for each sale with its outcome', () => {
        const sale = { id: 's', date: new Date('2025-04-02'), price: 120, shares: 10 };

        const rows = convertSalesToUIState([{ ...LOT, sales: [sale] }]);

        expect(rows).toHaveLength(1);
        expect(rows[0]).toMatchObject({
            date: '2025-04-02',
            purchase: { purchaseDate: '2023-09-30', purchasePrice: '$85.00' },
            gains: { total: '$350.00' },
            disposition: { name: 'Qualifying Disposition', taxes: { total: '$66.00' } },
        });
    });
});
