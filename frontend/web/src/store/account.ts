import * as lotApi from '@/api/resources/espp-lot';
import * as planApi from '@/api/resources/espp-plan';
import type { ESPPStore } from '@/store/espp-store';

/** Plans and lots saved to the signed-in user's account. */
function accountStore(userId: string): ESPPStore {
    return {
        listPlans: () => planApi.list(userId),
        createPlan: (plan) => planApi.create(userId, plan),
        updatePlan: (id, plan) => planApi.update(userId, id, plan),
        removePlan: (id) => planApi.remove(userId, id),
        listLots: () => lotApi.list(userId),
        // One at a time, so a failure leaves a known prefix saved.
        async createLots(lots): Promise<void> {
            for (const lot of lots) {
                await lotApi.create(userId, lot);
            }
        },
        removeLot: (id) => lotApi.remove(userId, id),
    };
}

export { accountStore };
