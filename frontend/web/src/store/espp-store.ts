import type { ESPPLot, ESPPPlan, NewESPPLot, NewESPPPlan } from '@fife/core';

/** Where a visitor's plans and lots are kept. */
interface ESPPStore {
    listPlans(): Promise<ESPPPlan[]>;
    createPlan(plan: NewESPPPlan): Promise<void>;
    updatePlan(id: string, plan: NewESPPPlan): Promise<void>;
    removePlan(id: string): Promise<void>;
    listLots(): Promise<ESPPLot[]>;
    createLots(lots: NewESPPLot[]): Promise<void>;
    removeLot(id: string): Promise<void>;
}

export type { ESPPStore };
