import { API_HOST, CACHE_BASE_USER } from '@/api/constants';
import type { Settings, RawUserSettings, UserSettings } from '@/domain/user/user-settings';
import { authHeader } from '@/utils/auth';
import { getCachedItem, setCachedItem, getCacheKey } from '@/utils/cache';

async function get(userId: string): Promise<UserSettings> {
    const cacheKey = getCacheKey([CACHE_BASE_USER, userId]);
    const cachedUser = getCachedItem(cacheKey) as RawUserSettings | null;

    if (cachedUser) {
        return parseRawUser(cachedUser);
    }

    const response = await fetch(`${API_HOST}/user`, {
        headers: await authHeader(),
    });

    if (response.status === 404) {
        throw new Error(`User not found: ${userId}`);
    } else if (!response.ok) {
        throw new Error(`Error fetching user: ${response.statusText}`);
    }

    const rawUser = await response.json();

    setCachedItem(cacheKey, rawUser);

    return parseRawUser(rawUser);
}

async function update(userId: string, userSettings: Settings): Promise<UserSettings> {
    const response = await fetch(`${API_HOST}/user`, {
        method: 'PUT',
        headers: {
            ...(await authHeader()),
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(userSettings),
    });

    if (!response.ok) {
        throw new Error(`Error updating user: ${response.statusText}`);
    }

    const rawUser = await response.json();

    const cacheKey = getCacheKey([CACHE_BASE_USER, userId]);
    setCachedItem(cacheKey, rawUser);

    return parseRawUser(rawUser);
}

export { get, update };

function parseRawUser(rawUser: RawUserSettings): UserSettings {
    return {
        ...rawUser,
        createdAt: new Date(rawUser.createdAt),
        updatedAt: new Date(rawUser.updatedAt),
    };
}
