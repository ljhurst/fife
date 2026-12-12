import type { ESPPLot, ESPPPurchase } from '@fife/core';

import { parseLotInput, type ESPPPurchaseInput } from '@/pages/work/_espp.form';

/** What importing a CSV would do, for the visitor to confirm. */
interface ImportPreview {
    lots: ESPPPurchase[];
    duplicates: number;
    /** Line numbers in the file, counting the header as line 1. */
    unreadableLines: number[];
}

function previewImport(
    records: Partial<ESPPPurchaseInput>[],
    saved: readonly ESPPLot[],
): ImportPreview {
    const savedKeys = new Set(saved.map(_identify));
    const preview: ImportPreview = { lots: [], duplicates: 0, unreadableLines: [] };

    records.forEach((record, index) => {
        const lot = parseLotInput(record);

        if (!lot) {
            preview.unreadableLines.push(index + 2);
        } else if (savedKeys.has(_identify(lot))) {
            preview.duplicates += 1;
        } else {
            preview.lots.push(lot);
        }
    });

    return preview;
}

export { previewImport };
export type { ImportPreview };

function _identify(lot: ESPPPurchase): string {
    return [
        lot.grantDate.getTime(),
        lot.purchaseDate.getTime(),
        lot.purchasePrice,
        lot.shares,
    ].join('|');
}
