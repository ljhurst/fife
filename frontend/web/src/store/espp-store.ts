import type { ESPPLot, NewESPPLot } from '@fife/core';

/** Where a visitor's lots are kept. */
interface ESPPStore {
    listLots(): Promise<ESPPLot[]>;
    createLots(lots: NewESPPLot[]): Promise<void>;
    removeLot(id: string): Promise<void>;
}

export type { ESPPStore };
