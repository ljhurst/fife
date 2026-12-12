/** The rules of an employee stock purchase plan that change how its lots are taxed. */
interface ESPPPlanTerms {
    readonly discountRate: number;
}

/** A saved plan that lots are bought through. */
interface ESPPPlan extends ESPPPlanTerms {
    readonly id: string;
    readonly name: string;
    readonly symbol: string;
    readonly lookback: boolean;
}

type NewESPPPlan = Omit<ESPPPlan, 'id'>;

export type { ESPPPlan, ESPPPlanTerms, NewESPPPlan };
