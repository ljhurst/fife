import type { ESPPPlan, NewESPPPlan } from '@fife/core';

import { deleteCachedItem, getCacheKey, getCachedItem, setCachedItem } from '@/api/cache';
import { CACHE_BASE_USER_ESPP_PLAN } from '@/api/constants';
import { authHeader } from '@/auth';
import { API_URL } from '@/constants';

async function list(userId: string): Promise<ESPPPlan[]> {
    const cacheKey = getCacheKey([CACHE_BASE_USER_ESPP_PLAN, userId]);
    const cachedPlans = getCachedItem(cacheKey) as ESPPPlan[] | null;

    if (cachedPlans) {
        return cachedPlans;
    }

    const response = await fetch(`${API_URL}/user/espp-plan`, {
        headers: await authHeader(),
    });

    if (!response.ok) {
        throw new Error(`Error fetching ESPP plans: ${response.statusText}`);
    }

    const plans = (await response.json()) as ESPPPlan[];

    setCachedItem(cacheKey, plans);

    return plans;
}

async function create(userId: string, plan: NewESPPPlan): Promise<void> {
    await _send(userId, 'POST', '/espp/plan', plan);
}

async function update(userId: string, planId: string, plan: NewESPPPlan): Promise<void> {
    await _send(userId, 'PUT', `/espp/plan/${planId}`, plan);
}

async function remove(userId: string, planId: string): Promise<void> {
    await _send(userId, 'DELETE', `/espp/plan/${planId}`);
}

export { list, create, update, remove };

async function _send(
    userId: string,
    method: string,
    path: string,
    plan?: NewESPPPlan,
): Promise<void> {
    const response = await fetch(`${API_URL}${path}`, {
        method,
        headers: {
            ...(await authHeader()),
            'Content-Type': 'application/json',
        },
        ...(plan ? { body: JSON.stringify(plan) } : {}),
    });

    if (!response.ok) {
        throw new Error(`Error saving ESPP plan: ${response.statusText}`);
    }

    deleteCachedItem(getCacheKey([CACHE_BASE_USER_ESPP_PLAN, userId]));
}
