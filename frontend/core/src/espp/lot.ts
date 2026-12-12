/** A lot as it arrives from outside: dates are text, and CSV numbers are too. */
interface ESPPLotRecord {
    id: string;
    grantDate: string;
    purchaseDate: string;
    offerStartPrice: number | string;
    offerEndPrice: number | string;
    purchasePrice: number | string;
    shares: number | string;
    planId?: string;
}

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
    readonly planId?: string;
}

/** What was bought, before it is put on a plan. */
type ESPPPurchase = Omit<ESPPLot, 'id' | 'sales' | 'planId'>;

/** A lot ready to be saved. */
type NewESPPLot = ESPPPurchase & { readonly planId: string };

function parseLot(record: ESPPLotRecord): ESPPLot {
    return {
        id: record.id,
        ...parsePurchase(record),
        ...(record.planId ? { planId: record.planId } : {}),
        sales: [],
    };
}

function parsePurchase(record: Omit<ESPPLotRecord, 'id' | 'planId'>): ESPPPurchase {
    return {
        grantDate: new Date(record.grantDate),
        purchaseDate: new Date(record.purchaseDate),
        offerStartPrice: Number(record.offerStartPrice),
        offerEndPrice: Number(record.offerEndPrice),
        purchasePrice: Number(record.purchasePrice),
        shares: Number(record.shares),
    };
}

export { parseLot, parsePurchase };
export type { ESPPLot, ESPPLotRecord, ESPPPurchase, ESPPSale, NewESPPLot };
