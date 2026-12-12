import * as lotApi from '@/api/resources/espp-lot';
import * as planApi from '@/api/resources/espp-plan';
import type { ESPPStore } from '@/store/espp-store';

/** Plans and lots saved to the signed-in user's account. */
function accountStore(): ESPPStore {
    return {
        listPlans: planApi.list,
        createPlan: planApi.create,
        updatePlan: planApi.update,
        removePlan: planApi.remove,
        listLots: lotApi.list,
        // One at a time, so a failure leaves a known prefix saved.
        async createLots(lots): Promise<void> {
            for (const lot of lots) {
                await lotApi.create(lot);
            }
        },
        removeLot: lotApi.remove,
    };
}

export { accountStore };
