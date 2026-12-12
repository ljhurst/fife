import { create, list, remove } from '@/api/resources/espp-lot';
import type { ESPPStore } from '@/store/espp-store';

/** Lots saved to the signed-in user's account. */
function accountStore(userId: string): ESPPStore {
    return {
        listLots: () => list(userId),
        // One at a time, so a failure leaves a known prefix saved.
        async createLots(lots): Promise<void> {
            for (const lot of lots) {
                await create(userId, lot);
            }
        },
        removeLot: (id) => remove(userId, id),
    };
}

export { accountStore };
