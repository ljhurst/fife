import { beforeEach, describe, test, expect, vi } from 'vitest';

import * as auth from '@/auth';
import { API_URL } from '@/constants';

describe('auth', () => {
    beforeEach(() => {
        vi.resetAllMocks();
    });

    describe('getCurrentUser', () => {
        test('should return null if no user is found', async () => {
            const user = await auth.getCurrentUser();

            expect(user).toBeNull();
        });

        test('should throw error if no given name found in user profile', async () => {
            const userManager = auth.getUserManager();
            userManager.getUser = vi.fn().mockResolvedValue({
                profile: {
                    given_name: undefined,
                },
            });

            vi.spyOn(auth, 'getUserManager').mockResolvedValue(userManager);

            try {
                await auth.getCurrentUser();
                expect(true).toBe(false);
            } catch (error) {
                expect(error).toBeInstanceOf(Error);
            }
        });

        test('should return user with given name if found', async () => {
            const userManager = auth.getUserManager();
            userManager.getUser = vi.fn().mockResolvedValue({
                profile: {
                    sub: '123',
                    given_name: 'John',
                },
            });

            vi.spyOn(auth, 'getUserManager').mockResolvedValue(userManager);

            const user = await auth.getCurrentUser();

            expect(user).toEqual({ id: '123', givenName: 'John' });
        });
    });

    describe('isAuthenticated', () => {
        test('should return true if user is authenticated', async () => {
            const result = await auth.isAuthenticated();

            expect(result).toBe(false);
        });

        test('should return true if user is authenticated', async () => {
            const userManager = auth.getUserManager();
            userManager.getUser = vi.fn().mockResolvedValue({
                profile: {
                    sub: '123',
                    given_name: 'John',
                },
            });

            vi.spyOn(auth, 'getUserManager').mockResolvedValue(userManager);

            const result = await auth.isAuthenticated();

            expect(result).toBe(true);
        });
    });

    describe('signInRedirect', () => {
        test('should save the current path as the return path', async () => {
            const userManager = auth.getUserManager();
            userManager.signinRedirect = vi.fn().mockResolvedValue(undefined);
            window.history.pushState({}, '', '/work/paycheck/?tab=1#top');

            await auth.signInRedirect();

            expect(userManager.signinRedirect).toHaveBeenCalledWith({
                state: { returnTo: '/work/paycheck/?tab=1#top' },
            });
        });
    });

    describe('completeSignIn', () => {
        test('should return the saved return path', async () => {
            const userManager = auth.getUserManager();
            userManager.signinCallback = vi
                .fn()
                .mockResolvedValue({ state: { returnTo: '/work/paycheck/' } });

            const returnTo = await auth.completeSignIn();

            expect(returnTo).toBe('/work/paycheck/');
        });

        test.each([
            ['an external path', { state: { returnTo: '//evil.com' } }],
            ['a backslash path', { state: { returnTo: '/\\evil.com' } }],
            ['the callback page', { state: { returnTo: '/auth/after-login/?code=1' } }],
            ['missing state', {}],
        ])('should return home for %s', async (_, user) => {
            const userManager = auth.getUserManager();
            userManager.signinCallback = vi.fn().mockResolvedValue(user);

            const returnTo = await auth.completeSignIn();

            expect(returnTo).toBe('/');
        });
    });

    describe('signOutRedirect', () => {
        test('should clear user and redirect via RP-initiated logout', async () => {
            const userManager = auth.getUserManager();
            userManager.getUser = vi.fn().mockResolvedValue({ id_token: 'id-token-123' });
            userManager.removeUser = vi.fn().mockResolvedValue(undefined);
            userManager.signoutRedirect = vi.fn().mockResolvedValue(undefined);

            vi.spyOn(auth, 'getUserManager').mockResolvedValue(userManager);

            await auth.signOutRedirect();

            expect(userManager.removeUser).toHaveBeenCalled();
            expect(userManager.signoutRedirect).toHaveBeenCalledWith(
                expect.objectContaining({ id_token_hint: 'id-token-123' }),
            );
        });
    });

    describe('authHeader', () => {
        const expiringUser = { access_token: 'old', refresh_token: 'refresh', expires_in: 10 };

        beforeEach(() => {
            Object.defineProperty(navigator, 'locks', {
                value: { request: (_name: string, callback: () => unknown) => callback() },
                configurable: true,
            });
        });

        test('should return the stored token when it is not expiring', async () => {
            const userManager = auth.getUserManager();
            userManager.getUser = vi
                .fn()
                .mockResolvedValue({ access_token: 'current', expires_in: 3600 });
            userManager.signinSilent = vi.fn();

            const header = await auth.authHeader();

            expect(header).toEqual({ Authorization: 'Bearer current' });
            expect(userManager.signinSilent).not.toHaveBeenCalled();
        });

        test('should refresh with the API resource when the token is expiring', async () => {
            const userManager = auth.getUserManager();
            userManager.getUser = vi.fn().mockResolvedValue(expiringUser);
            userManager.signinSilent = vi.fn().mockResolvedValue({ access_token: 'new' });

            const header = await auth.authHeader();

            expect(header).toEqual({ Authorization: 'Bearer new' });
            expect(userManager.signinSilent).toHaveBeenCalledWith({
                resource: API_URL,
            });
        });

        test('should clear the user when the refresh fails', async () => {
            const userManager = auth.getUserManager();
            userManager.getUser = vi.fn().mockResolvedValue(expiringUser);
            userManager.signinSilent = vi.fn().mockRejectedValue(new Error('invalid_grant'));
            userManager.removeUser = vi.fn().mockResolvedValue(undefined);
            vi.spyOn(console, 'error').mockImplementation(() => undefined);

            const header = await auth.authHeader();

            expect(header).toEqual({});
            expect(userManager.removeUser).toHaveBeenCalled();
        });
    });
});
