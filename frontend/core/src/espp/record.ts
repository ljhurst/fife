interface ESPPPurchaseInput {
    grantDate: string;
    purchaseDate: string;
    offerStartPrice: string;
    offerEndPrice: string;
    purchasePrice: string;
    shares: string;
}

interface ESPPPurchaseRaw extends ESPPPurchaseInput {
    id: string;
}

export type { ESPPPurchaseInput, ESPPPurchaseRaw };
