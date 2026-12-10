import { describe, expect, test } from 'vitest';

import { calculatePaychecksRemaining, isPayFrequency, type PayFrequency } from '#/index.ts';

const MILLISECONDS_PER_DAY = 1000 * 60 * 60 * 24;

describe('paychecks-remaining', () => {
    describe('calculatePaychecksRemaining', () => {
        test.each<[PayFrequency, string, number]>([
            [52, '2026-12-25', 1],
            [52, '2026-12-24', 2],
            [26, '2025-04-18', 19],
            [26, '2026-12-28', 1],
            [26, '2026-12-31', 1],
            [24, '2026-01-15', 24],
            [24, '2026-01-30', 23],
            [24, '2026-12-31', 1],
            [12, '2026-01-31', 12],
            [12, '2026-12-01', 1],
        ])('should count %i a year from %s as %i', (paychecksPerYear, date, expected) => {
            const nextPaycheckDate = new Date(date);

            expect(calculatePaychecksRemaining({ paychecksPerYear, nextPaycheckDate })).toBe(
                expected,
            );
        });

        test.each<[PayFrequency, number]>([
            [52, 7],
            [26, 14],
        ])('should match the pay dates for %i a year, from any date', (paychecksPerYear, days) => {
            for (let time = Date.UTC(2028, 0, 1); time < Date.UTC(2029, 0, 1);) {
                let payDates = 0;
                for (
                    let pay = time;
                    pay < Date.UTC(2029, 0, 1);
                    pay += days * MILLISECONDS_PER_DAY
                ) {
                    payDates += 1;
                }

                const nextPaycheckDate = new Date(time);
                expect(calculatePaychecksRemaining({ paychecksPerYear, nextPaycheckDate })).toBe(
                    payDates,
                );

                time += MILLISECONDS_PER_DAY;
            }
        });
    });

    describe('isPayFrequency', () => {
        test.each([0, 13, NaN])('should reject %d', (value) => {
            expect(isPayFrequency(value)).toBe(false);
        });
    });
});
