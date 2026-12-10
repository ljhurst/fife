import { parseNewLot } from '@fife/core';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

import { API_HOST } from '@/api/constants';
import { create, list, remove } from '@/api/resources/espp-lot';

describe('espp-lot', () => {
    const mockUserId = 'user-123';
    const mockLotId = 'lot-456';

    const mockBody = {
        grantDate: '2023-01-01',
        purchaseDate: '2023-06-30',
        offerStartPrice: 150,
        offerEndPrice: 160,
        purchasePrice: 136,
        shares: 10,
    };
    const mockRecord = { id: mockLotId, ...mockBody };
    const mockNewLot = parseNewLot(mockBody);

    beforeEach(() => {
        vi.resetAllMocks();
    });

    afterEach(() => {
        vi.restoreAllMocks();
        localStorage.clear();
    });

    describe('list', () => {
        it('should return parsed lots, then serve them from the cache', async () => {
            global.fetch = vi.fn().mockResolvedValue({
                ok: true,
                json: vi.fn().mockResolvedValue([mockRecord]),
            });
            const expected = [{ id: mockLotId, ...mockNewLot, sales: [] }];

            expect(await list(mockUserId)).toEqual(expected);
            expect(await list(mockUserId)).toEqual(expected);

            expect(global.fetch).toHaveBeenCalledTimes(1);
            expect(global.fetch).toHaveBeenCalledWith(`${API_HOST}/user/espp-lot`, {
                headers: {},
            });
        });

        it('should throw error on API failure', async () => {
            global.fetch = vi.fn().mockResolvedValue({
                ok: false,
                statusText: 'Internal Server Error',
            });

            await expect(list(mockUserId)).rejects.toThrow(
                'Error fetching ESPP lots: Internal Server Error',
            );
        });
    });

    describe('create', () => {
        it('should send the lot with plain dates and numbers', async () => {
            global.fetch = vi.fn().mockResolvedValue({ ok: true });

            await create(mockUserId, mockNewLot);

            expect(global.fetch).toHaveBeenCalledWith(`${API_HOST}/espp/lot`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(mockBody),
            });
        });

        it('should throw error on create failure', async () => {
            global.fetch = vi.fn().mockResolvedValue({
                ok: false,
                statusText: 'Bad Request',
            });

            await expect(create(mockUserId, mockNewLot)).rejects.toThrow(
                'Error creating ESPP lot: Bad Request',
            );
        });
    });

    describe('remove', () => {
        it('should delete an ESPP lot successfully', async () => {
            global.fetch = vi.fn().mockResolvedValue({
                ok: true,
            });

            await remove(mockUserId, mockLotId);

            expect(global.fetch).toHaveBeenCalledWith(`${API_HOST}/espp/lot/${mockLotId}`, {
                method: 'DELETE',
                headers: {},
            });
        });

        it('should throw error on delete failure', async () => {
            global.fetch = vi.fn().mockResolvedValue({
                ok: false,
                statusText: 'Not Found',
            });

            await expect(remove(mockUserId, mockLotId)).rejects.toThrow(
                'Error deleting ESPP lot: Not Found',
            );
        });
    });
});
