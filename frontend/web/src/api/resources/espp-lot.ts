import { parseLot, type ESPPLot, type ESPPLotRecord, type NewESPPLot } from '@fife/core';

import { API_HOST, CACHE_BASE_USER_ESPP_LOT } from '@/api/constants';
import { authHeader } from '@/utils/auth';
import { deleteCachedItem, getCacheKey, getCachedItem, setCachedItem } from '@/utils/cache';
import { formatDateYYYYMMDD } from '@/utils/date';

async function list(userId: string): Promise<ESPPLot[]> {
    const cacheKey = getCacheKey([CACHE_BASE_USER_ESPP_LOT, userId]);
    const cachedRecords = getCachedItem(cacheKey) as ESPPLotRecord[] | null;

    if (cachedRecords) {
        return cachedRecords.map(parseLot);
    }

    const response = await fetch(`${API_HOST}/user/espp-lot`, {
        headers: await authHeader(),
    });

    if (!response.ok) {
        throw new Error(`Error fetching ESPP lots: ${response.statusText}`);
    }

    const records = (await response.json()) as ESPPLotRecord[];

    setCachedItem(cacheKey, records);

    return records.map(parseLot);
}

async function create(userId: string, lot: NewESPPLot): Promise<void> {
    const response = await fetch(`${API_HOST}/espp/lot`, {
        method: 'POST',
        headers: {
            ...(await authHeader()),
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({
            ...lot,
            grantDate: formatDateYYYYMMDD(lot.grantDate),
            purchaseDate: formatDateYYYYMMDD(lot.purchaseDate),
        }),
    });

    if (!response.ok) {
        throw new Error(`Error creating ESPP lot: ${response.statusText}`);
    }

    deleteCachedItem(getCacheKey([CACHE_BASE_USER_ESPP_LOT, userId]));
}

async function remove(userId: string, lotId: string): Promise<void> {
    const response = await fetch(`${API_HOST}/espp/lot/${lotId}`, {
        method: 'DELETE',
        headers: await authHeader(),
    });

    if (!response.ok) {
        throw new Error(`Error deleting ESPP lot: ${response.statusText}`);
    }

    deleteCachedItem(getCacheKey([CACHE_BASE_USER_ESPP_LOT, userId]));
}

export { list, create, remove };
