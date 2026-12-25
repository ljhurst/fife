import { getCachedItem, setCachedItem, getCacheKey } from '@/api/cache';
import { CACHE_BASE_USER } from '@/api/constants';
import { request, RequestError } from '@/api/request';
import type { Settings, RawUserSettings, UserSettings } from '@/api/user-settings';

class UserNotFoundError extends Error {
    constructor(userId: string) {
        super(`User not found: ${userId}`);
        this.name = 'UserNotFoundError';
    }
}

async function get(userId: string): Promise<UserSettings> {
    const cacheKey = getCacheKey([CACHE_BASE_USER, userId]);
    const cachedUser = getCachedItem(cacheKey) as RawUserSettings | null;

    if (cachedUser) {
        return parseRawUser(cachedUser);
    }

    const response = await request('GET', '/user').catch((error: unknown) => {
        if (error instanceof RequestError && error.status === 404) {
            throw new UserNotFoundError(userId);
        }

        throw error;
    });
    const rawUser = await response.json();

    setCachedItem(cacheKey, rawUser);

    return parseRawUser(rawUser);
}

async function update(userId: string, userSettings: Settings): Promise<UserSettings> {
    const response = await request('PUT', '/user', userSettings);

    const rawUser = await response.json();

    const cacheKey = getCacheKey([CACHE_BASE_USER, userId]);
    setCachedItem(cacheKey, rawUser);

    return parseRawUser(rawUser);
}

export { get, update, UserNotFoundError };

function parseRawUser(rawUser: RawUserSettings): UserSettings {
    return {
        ...rawUser,
        createdAt: new Date(rawUser.createdAt),
        updatedAt: new Date(rawUser.updatedAt),
    };
}
