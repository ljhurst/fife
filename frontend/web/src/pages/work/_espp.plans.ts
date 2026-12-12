import type { ESPPLot, ESPPPlan } from '@fife/core';

import type { CurrentUser } from '@/auth';
import {
    createESPPPlanInput,
    parsePlanInput,
    toPercent,
    toPlanInput,
    type ESPPPlanInput,
} from '@/pages/work/_espp.plan-form';
import { storeFor } from '@/store/for-user';
import type { XData } from '@/ui/x-data';

interface PlansData {
    plans: ESPPPlan[];
    lotCounts: Record<string, number>;
    planForm: { planId: string | null; input: ESPPPlanInput } | null;
    canSavePlan: boolean;
    isSavingPlan: boolean;
    planError: string;
}

interface PlanMethods {
    toPercent: typeof toPercent;
    openPlanForm: () => void;
    editPlan: (event: Event) => void;
    closePlanForm: () => void;
    onPlanInput: () => void;
    savePlan: () => Promise<void>;
    deletePlan: (event: Event) => Promise<void>;
}

type PlansXData = XData<
    PlansData & { user: CurrentUser | null; lots: ESPPLot[] },
    PlanMethods & { load: () => Promise<void> }
>;

function createPlansData(): PlansData {
    return {
        plans: [],
        lotCounts: {},
        planForm: null,
        canSavePlan: false,
        isSavingPlan: false,
        planError: '',
    };
}

const planMethods: PlanMethods = {
    toPercent,
    openPlanForm(this: PlansXData): void {
        this.data.planError = '';
        this.data.canSavePlan = false;
        this.data.planForm = { planId: null, input: createESPPPlanInput() };
    },
    editPlan(this: PlansXData, event: Event): void {
        const plan = _findPlan(this.data.plans, event);

        this.data.planError = '';
        this.data.canSavePlan = true;
        this.data.planForm = { planId: plan.id, input: toPlanInput(plan) };
    },
    closePlanForm(this: PlansXData): void {
        this.data.planForm = null;
    },
    onPlanInput(this: PlansXData): void {
        const input = this.data.planForm?.input;

        this.data.canSavePlan = !!input && parsePlanInput(input) !== undefined;
    },
    async savePlan(this: PlansXData): Promise<void> {
        const form = this.data.planForm;
        const plan = form && parsePlanInput(form.input);

        if (!form || !plan) {
            return;
        }

        const saved = this.data.plans.find(({ id }) => id === form.planId);
        const lotCount = saved ? (this.data.lotCounts[saved.id] ?? 0) : 0;

        if (saved && lotCount > 0 && saved.discountRate !== plan.discountRate) {
            const isConfirmed = confirm(
                `This recalculates ${lotCount} lot(s). ` +
                    'If the terms of your plan changed, create a new plan instead.',
            );

            if (!isConfirmed) {
                return;
            }
        }

        try {
            this.data.isSavingPlan = true;
            const store = storeFor(this.data.user);

            if (saved) {
                await store.updatePlan(saved.id, plan);
            } else {
                await store.createPlan(plan);
            }

            this.data.planForm = null;
            await this.methods.load.bind(this)();
        } catch (error) {
            console.error('Error saving ESPP plan:', error);
            this.data.planError = 'The plan could not be saved.';
        } finally {
            this.data.isSavingPlan = false;
        }
    },
    async deletePlan(this: PlansXData, event: Event): Promise<void> {
        const plan = _findPlan(this.data.plans, event);

        if (!confirm(`Delete the plan "${plan.name}"?`)) {
            return;
        }

        try {
            this.data.planError = '';
            await storeFor(this.data.user).removePlan(plan.id);
        } catch (error) {
            console.error('Error deleting ESPP plan:', error);
            this.data.planError = 'The plan could not be deleted.';
        }

        await this.methods.load.bind(this)();
    },
};

export { createPlansData, planMethods };
export type { PlanMethods, PlansData };

function _findPlan(plans: ESPPPlan[], event: Event): ESPPPlan {
    const element = (event.target as HTMLElement).closest<HTMLElement>('[data-plan-id]');
    const plan = plans.find(({ id }) => id === element?.dataset['planId']);

    if (!plan) {
        throw new Error('Plan not found for button');
    }

    return plan;
}
