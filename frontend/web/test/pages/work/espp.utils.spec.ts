import { describe, expect, test } from 'vitest';

import { convertEsppTaxesToUIState, type ESPPTaxesUI } from '@/pages/work/_espp.utils';
import { loadESPPPurchasesTaxes, updateMarketDependentValues } from '@/utils/espp-calculations';

function stcgTaxesAt(marketPrice: number): ESPPTaxesUI {
    const { purchases } = loadESPPPurchasesTaxes([
        {
            id: '1',
            grantDate: '2023-04-01',
            purchaseDate: '2023-09-30',
            offerStartPrice: '100',
            offerEndPrice: '110',
            purchasePrice: '85',
            shares: '100',
        },
    ]);
    const [purchase] = convertEsppTaxesToUIState(
        updateMarketDependentValues(purchases, marketPrice),
    );

    return purchase!.dispositions!.disqualifyingSTCG.taxes;
}

describe('convertEsppTaxesToUIState', () => {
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
