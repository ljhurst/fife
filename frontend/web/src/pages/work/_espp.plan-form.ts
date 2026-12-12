import type { ESPPPlan, NewESPPPlan } from '@fife/core';

// Tax-qualified plans can't discount the stock by more than this.
const MAX_DISCOUNT_PERCENT = 15;

/** The plan form, where every field is still text. */
interface ESPPPlanInput {
    name: string;
    symbol: string;
    discountPercent: string;
    lookback: '' | 'yes' | 'no';
}

function createESPPPlanInput(): ESPPPlanInput {
    return { name: '', symbol: '', discountPercent: '', lookback: '' };
}

function toPlanInput(plan: ESPPPlan): ESPPPlanInput {
    return {
        name: plan.name,
        symbol: plan.symbol,
        discountPercent: String(toPercent(plan.discountRate)),
        lookback: plan.lookback ? 'yes' : 'no',
    };
}

/** Turns the form into a plan, or undefined if any value is missing or impossible. */
function parsePlanInput(input: ESPPPlanInput): NewESPPPlan | undefined {
    const name = input.name.trim();
    const symbol = input.symbol.trim().toUpperCase();
    const percent = String(input.discountPercent).trim();
    const discount = Number(percent);
    const isDiscountValid = percent !== '' && discount >= 0 && discount <= MAX_DISCOUNT_PERCENT;

    if (!name || !symbol || !isDiscountValid || !input.lookback) {
        return undefined;
    }

    return { name, symbol, discountRate: discount / 100, lookback: input.lookback === 'yes' };
}

function toPercent(rate: number): number {
    return Math.round(rate * 10000) / 100;
}

export { createESPPPlanInput, parsePlanInput, toPercent, toPlanInput };
export type { ESPPPlanInput };
