import type { ESPPPlan, NewESPPPlan } from '@fife/core';

import { request } from '@/api/request';

async function list(): Promise<ESPPPlan[]> {
    const response = await request('GET', '/user/espp-plan');

    return (await response.json()) as ESPPPlan[];
}

async function create(plan: NewESPPPlan): Promise<void> {
    await request('POST', '/espp/plan', plan);
}

async function update(planId: string, plan: NewESPPPlan): Promise<void> {
    await request('PUT', `/espp/plan/${planId}`, plan);
}

async function remove(planId: string): Promise<void> {
    await request('DELETE', `/espp/plan/${planId}`);
}

export { list, create, update, remove };
