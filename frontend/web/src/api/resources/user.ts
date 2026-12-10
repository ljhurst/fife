import { getCachedItem, setCachedItem, getCacheKey } from '@/api/cache';
import { CACHE_BASE_USER } from '@/api/constants';
import type { Settings, RawUserSettings, UserSettings } from '@/api/user-settings';
import { authHeader } from '@/auth';
import { API_URL } from '@/constants';

async function get(userId: string): Promise<UserSettings> {
    const cacheKey = getCacheKey([CACHE_BASE_USER, userId]);
    const cachedUser = getCachedItem(cacheKey) as RawUserSettings | null;

    if (cachedUser) {
        return parseRawUser(cachedUser);
    }

    const response = await fetch(`${API_URL}/user`, {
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
    const response = await fetch(`${API_URL}/user`, {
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
