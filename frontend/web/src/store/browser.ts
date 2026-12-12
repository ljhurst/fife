import {
    parseLot,
    type ESPPLot,
    type ESPPLotRecord,
    type ESPPPlan,
    type NewESPPLot,
} from '@fife/core';

import { formatDateYYYYMMDD } from '@/format/date';
import type { ESPPStore } from '@/store/espp-store';

// Signing out removes every key starting with "fife", and these must survive it.
const BROWSER_LOTS_KEY = 'espp-lots';
const BROWSER_PLANS_KEY = 'espp-plans';

interface BrowserESPPStore extends ESPPStore {
    clear(): Promise<void>;
}

/** Plans and lots saved in this browser only. */
function browserStore(): BrowserESPPStore {
    return {
        async listPlans(): Promise<ESPPPlan[]> {
            return _read<ESPPPlan>(BROWSER_PLANS_KEY);
        },
        async createPlan(plan): Promise<void> {
            const plans = _read<ESPPPlan>(BROWSER_PLANS_KEY);
            const lots = _read<ESPPLotRecord>(BROWSER_LOTS_KEY);
            const id = crypto.randomUUID();

            _write(BROWSER_PLANS_KEY, [...plans, { ...plan, id }]);

            // Lots saved before there were plans can only belong to the first one.
            if (plans.length === 0 && lots.length > 0) {
                _write(
                    BROWSER_LOTS_KEY,
                    lots.map((lot) => ({ ...lot, planId: lot.planId ?? id })),
                );
            }
        },
        async updatePlan(id, plan): Promise<void> {
            const plans = _read<ESPPPlan>(BROWSER_PLANS_KEY);

            _write(
                BROWSER_PLANS_KEY,
                plans.map((saved) => (saved.id === id ? { ...plan, id } : saved)),
            );
        },
        async removePlan(id): Promise<void> {
            if (_read<ESPPLotRecord>(BROWSER_LOTS_KEY).some((lot) => lot.planId === id)) {
                throw new Error('ESPP plan has lots');
            }

            const plans = _read<ESPPPlan>(BROWSER_PLANS_KEY);

            _write(
                BROWSER_PLANS_KEY,
                plans.filter((plan) => plan.id !== id),
            );
        },
        async listLots(): Promise<ESPPLot[]> {
            return _read<ESPPLotRecord>(BROWSER_LOTS_KEY).map(parseLot);
        },
        async createLots(lots): Promise<void> {
            const saved = _read<ESPPLotRecord>(BROWSER_LOTS_KEY);

            _write(BROWSER_LOTS_KEY, [...saved, ...lots.map(_toRecord)]);
        },
        async removeLot(id): Promise<void> {
            const saved = _read<ESPPLotRecord>(BROWSER_LOTS_KEY);

            _write(
                BROWSER_LOTS_KEY,
                saved.filter((lot) => lot.id !== id),
            );
        },
        async clear(): Promise<void> {
            localStorage.removeItem(BROWSER_LOTS_KEY);
            localStorage.removeItem(BROWSER_PLANS_KEY);
        },
    };
}

export { BROWSER_LOTS_KEY, BROWSER_PLANS_KEY, browserStore };
export type { BrowserESPPStore };

// Unreadable data throws rather than reading as empty, so a later save can't overwrite it.
function _read<T>(key: string): T[] {
    const stored = localStorage.getItem(key);

    if (stored === null) {
        return [];
    }

    const items: unknown = JSON.parse(stored);

    if (!Array.isArray(items)) {
        throw new Error(`Stored ${key} is not a list`);
    }

    return items as T[];
}

function _write(key: string, items: object[]): void {
    localStorage.setItem(key, JSON.stringify(items));
}

function _toRecord(lot: NewESPPLot): ESPPLotRecord {
    return {
        ...lot,
        id: crypto.randomUUID(),
        grantDate: formatDateYYYYMMDD(lot.grantDate),
        purchaseDate: formatDateYYYYMMDD(lot.purchaseDate),
    };
}
