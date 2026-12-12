/** The rules of an employee stock purchase plan that change how its lots are taxed. */
interface ESPPPlanTerms {
    readonly discountRate: number;
    readonly lookback: boolean;
}

export type { ESPPPlanTerms };
