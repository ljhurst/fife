import { parseNewLot, type NewESPPLot } from '@fife/core';

import { hasAllValues } from '@/ui/form';

/** The new-lot form, where every field is still text. */
interface ESPPPurchaseInput {
    grantDate: string;
    purchaseDate: string;
    offerStartPrice: string;
    offerEndPrice: string;
    purchasePrice: string;
    shares: string;
}

const ESPP_PURCHASE_INPUT_REQUIRED_FIELDS = [
    'grantDate',
    'purchaseDate',
    'offerStartPrice',
    'offerEndPrice',
    'purchasePrice',
    'shares',
] as const satisfies ReadonlyArray<keyof ESPPPurchaseInput>;

function createESPPPurchaseInput(): ESPPPurchaseInput {
    return {
        grantDate: '',
        purchaseDate: '',
        offerStartPrice: '',
        offerEndPrice: '',
        purchasePrice: '',
        shares: '',
    };
}

/** Turns form or CSV text into a lot, or undefined if any value is missing or impossible. */
function parseLotInput(input: Partial<ESPPPurchaseInput>): NewESPPLot | undefined {
    const lot = parseNewLot({ ...createESPPPurchaseInput(), ...input });
    const amounts = [lot.offerStartPrice, lot.offerEndPrice, lot.purchasePrice, lot.shares];

    return hasAllValues(lot) && amounts.every((amount) => amount > 0) ? lot : undefined;
}

export { ESPP_PURCHASE_INPUT_REQUIRED_FIELDS, createESPPPurchaseInput, parseLotInput };
export type { ESPPPurchaseInput };
