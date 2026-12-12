import { afterEach, describe, expect, test, vi } from 'vitest';

import { request, RequestError } from '@/api/request';
import { API_URL } from '@/constants';

afterEach(() => vi.unstubAllGlobals());

describe('request', () => {
    test('should send a body as JSON', async () => {
        const fetched = vi.fn().mockResolvedValue({ ok: true });
        vi.stubGlobal('fetch', fetched);

        await request('PUT', '/thing', { a: 1 });

        expect(fetched).toHaveBeenCalledWith(`${API_URL}/thing`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: '{"a":1}',
        });
    });

    test('should throw with the status when the call fails', async () => {
        vi.stubGlobal(
            'fetch',
            vi.fn().mockResolvedValue({ ok: false, status: 409, statusText: 'Conflict' }),
        );

        const error = await request('DELETE', '/thing').catch((caught: unknown) => caught);

        expect(error).toBeInstanceOf(RequestError);
        expect(error).toMatchObject({ status: 409, message: 'DELETE /thing failed: Conflict' });
    });
});
