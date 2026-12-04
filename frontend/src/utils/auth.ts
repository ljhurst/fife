import { UserManager, WebStorageStateStore, type User } from 'oidc-client-ts';

import { ROUTES } from '@/constants';
import type { CurrentUser } from '@/domain/auth/current-user';
import { getRuntimeConfig } from '@/utils/runtime';

const AUTHORITY = 'https://lasso.bylukehurst.com/';
const CLIENT_ID = 'fife';
const FIFE_RESOURCE_INDICATOR = 'https://fi37z0j9pg.execute-api.us-east-1.amazonaws.com/prod';
const AFTER_LOGIN_URL = `${getRuntimeConfig().baseUrl}/${ROUTES.AUTH_AFTER_LOGIN}`;
const AFTER_LOGOUT_URL = `${getRuntimeConfig().baseUrl}/`;
const TOKEN_REFRESH_LEEWAY_SECONDS = 60;
const TOKEN_REFRESH_LOCK_NAME = 'fife-token-refresh';

const LASSO_AUTH_CONFIG = {
    authority: AUTHORITY,
    client_id: CLIENT_ID,
    redirect_uri: AFTER_LOGIN_URL,
    post_logout_redirect_uri: AFTER_LOGOUT_URL,
    response_type: 'code',
    scope: 'openid profile offline_access',
    extraQueryParams: { resource: FIFE_RESOURCE_INDICATOR },
    extraTokenParams: { resource: FIFE_RESOURCE_INDICATOR },
    // Built-in renewal refreshes without `resource`, which yields a token the API rejects.
    automaticSilentRenew: false,
    userStore: new WebStorageStateStore({ store: window.localStorage }),
};

const USER_MANAGER = new UserManager({
    ...LASSO_AUTH_CONFIG,
});

interface SignInState {
    returnTo: string;
}

function getUserManager(): UserManager {
    return USER_MANAGER;
}

async function getCurrentUser(): Promise<CurrentUser | null> {
    const userManager = getUserManager();
    const user = await userManager.getUser();

    if (!user) {
        return null;
    }

    if (!user.profile.sub || !user.profile.given_name) {
        throw new Error('Missing required user attributes');
    }

    return {
        id: user.profile.sub,
        givenName: user.profile.given_name,
    };
}

async function isAuthenticated(): Promise<boolean> {
    const currentUser = await getCurrentUser();

    return currentUser !== null;
}

async function signInRedirect(): Promise<void> {
    const { pathname, search, hash } = window.location;
    const state: SignInState = { returnTo: `${pathname}${search}${hash}` };

    await getUserManager().signinRedirect({ state });
}

async function completeSignIn(): Promise<string> {
    const user = await getUserManager().signinCallback();
    const state = user?.state as SignInState | undefined;

    return toSafeReturnPath(state?.returnTo);
}

function toSafeReturnPath(returnTo: string | undefined): string {
    if (!returnTo) {
        return ROUTES.HOME;
    }

    const origin = getRuntimeConfig().baseUrl;
    const url = new URL(returnTo, origin);
    const isSameOrigin = url.origin === origin;
    const isCallbackPage = url.pathname.startsWith(`/${ROUTES.AUTH_AFTER_LOGIN}`);

    if (!isSameOrigin || isCallbackPage) {
        return ROUTES.HOME;
    }

    return `${url.pathname}${url.search}${url.hash}`;
}

async function signOutRedirect(): Promise<void> {
    const userManager = getUserManager();

    const user = await userManager.getUser();

    await userManager.removeUser();

    await userManager.signoutRedirect({
        ...(user?.id_token ? { id_token_hint: user.id_token } : {}),
        post_logout_redirect_uri: AFTER_LOGOUT_URL,
    });
}

async function authHeader(): Promise<Record<string, string>> {
    const user = await _getFreshUser();

    if (!user) {
        return {};
    }

    return { Authorization: `Bearer ${user.access_token}` };
}

export {
    getUserManager,
    getCurrentUser,
    isAuthenticated,
    signInRedirect,
    completeSignIn,
    signOutRedirect,
    authHeader,
};

async function _getFreshUser(): Promise<User | null> {
    const user = await getUserManager().getUser();

    if (!user || _isFresh(user) || !user.refresh_token) {
        return user;
    }

    return _refreshUser();
}

function _isFresh(user: User): boolean {
    return (user.expires_in ?? 0) > TOKEN_REFRESH_LEEWAY_SECONDS;
}

// Lasso rotates refresh tokens and revokes the grant when one is reused,
// so tabs must not refresh concurrently.
async function _refreshUser(): Promise<User | null> {
    return navigator.locks.request(TOKEN_REFRESH_LOCK_NAME, async () => {
        const userManager = getUserManager();
        const latestUser = await userManager.getUser();

        if (latestUser && _isFresh(latestUser)) {
            return latestUser;
        }

        try {
            return await userManager.signinSilent({ resource: FIFE_RESOURCE_INDICATOR });
        } catch (error) {
            console.error('Error refreshing access token:', error);
            await userManager.removeUser();
            return null;
        }
    });
}
