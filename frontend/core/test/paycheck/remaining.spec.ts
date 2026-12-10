import { describe, expect, test } from 'vitest';

import { calculatePaychecksRemaining } from '#/index.ts';

describe('paychecks-remaining', () => {
    describe('calculatePaychecksRemaining', () => {
        test('should calculate paychecks remaining correctly', () => {
            const input = {
                paychecksPerYear: 26,
                nextPaycheckDate: new Date('2025-04-18T00:00:00Z'),
            };
            const expected = 18;
            expect(calculatePaychecksRemaining(input)).toBe(expected);
        });

        test('should handle edge cases correctly', () => {
            const input = {
                paychecksPerYear: 26,
                nextPaycheckDate: new Date('2025-04-17T00:00:00Z'),
            };
            const expected = 19;
            expect(calculatePaychecksRemaining(input)).toBe(expected);
        });
    });
});
