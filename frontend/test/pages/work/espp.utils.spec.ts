import { describe, expect, test } from 'vitest';

import { convertEsppTaxesToUIState } from '@/pages/work/_espp.utils';
import { loadESPPPurchasesTaxes, updateMarketDependentValues } from '@/utils/espp-calculations';

describe('convertEsppTaxesToUIState', () => {
    test('should label losses and show the amount carried forward', () => {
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

        const [purchase] = convertEsppTaxesToUIState(updateMarketDependentValues(purchases, 60));

        expect(purchase!.dispositions!.disqualifyingSTCG.taxes.details).toEqual([
            { label: 'Ordinary Income', amount: '$600.00' },
            { label: 'STCG loss (offsets income)', amount: '-$720.00' },
            { label: 'Loss carried forward (not in total)', amount: '$2,000.00' },
        ]);
    });
});
