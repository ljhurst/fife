import { type ESPPPurchaseRaw } from '#/espp/record.ts';

interface ESPPSale {
    readonly id: string;
    readonly date: Date;
    readonly price: number;
    readonly shares: number;
}

interface ESPPLot {
    readonly id: string;
    readonly grantDate: Date;
    readonly purchaseDate: Date;
    readonly offerStartPrice: number;
    readonly offerEndPrice: number;
    readonly purchasePrice: number;
    readonly shares: number;
    readonly sales: readonly ESPPSale[];
}

function parseLot(record: ESPPPurchaseRaw): ESPPLot {
    return {
        id: record.id,
        grantDate: new Date(record.grantDate),
        purchaseDate: new Date(record.purchaseDate),
        offerStartPrice: Number(record.offerStartPrice),
        offerEndPrice: Number(record.offerEndPrice),
        purchasePrice: Number(record.purchasePrice),
        shares: Number(record.shares),
        sales: [],
    };
}

export { parseLot };
export type { ESPPLot, ESPPSale };
