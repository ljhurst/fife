import { parseLot, type ESPPLot, type ESPPLotRecord, type NewESPPLot } from '@fife/core';

import { formatDateYYYYMMDD } from '@/format/date';
import type { ESPPStore } from '@/store/espp-store';

// Signing out removes every key starting with "fife", and these must survive it.
const BROWSER_LOTS_KEY = 'espp-lots';

interface BrowserESPPStore extends ESPPStore {
    clear(): Promise<void>;
}

/** Lots saved in this browser only. */
function browserStore(): BrowserESPPStore {
    return {
        async listLots(): Promise<ESPPLot[]> {
            return _read().map(parseLot);
        },
        async createLots(lots): Promise<void> {
            _write([..._read(), ...lots.map(_toRecord)]);
        },
        async removeLot(id): Promise<void> {
            _write(_read().filter((record) => record.id !== id));
        },
        async clear(): Promise<void> {
            localStorage.removeItem(BROWSER_LOTS_KEY);
        },
    };
}

export { BROWSER_LOTS_KEY, browserStore };
export type { BrowserESPPStore };

// Unreadable data throws rather than reading as empty, so a later save can't overwrite it.
function _read(): ESPPLotRecord[] {
    const stored = localStorage.getItem(BROWSER_LOTS_KEY);

    if (stored === null) {
        return [];
    }

    const records: unknown = JSON.parse(stored);

    if (!Array.isArray(records)) {
        throw new Error('Stored ESPP lots are not a list');
    }

    return records as ESPPLotRecord[];
}

function _write(records: ESPPLotRecord[]): void {
    localStorage.setItem(BROWSER_LOTS_KEY, JSON.stringify(records));
}

function _toRecord(lot: NewESPPLot): ESPPLotRecord {
    return {
        ...lot,
        id: crypto.randomUUID(),
        grantDate: formatDateYYYYMMDD(lot.grantDate),
        purchaseDate: formatDateYYYYMMDD(lot.purchaseDate),
    };
}
