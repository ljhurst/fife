import { describe, expect, test } from 'vitest';

import { calculatePaychecksRemaining, isPaySchedule, type PaySchedule } from '#/index.ts';

const MILLISECONDS_PER_DAY = 1000 * 60 * 60 * 24;

describe('paychecks-remaining', () => {
    describe('calculatePaychecksRemaining', () => {
        test.each<[PaySchedule, string, number]>([
            ['weekly', '2026-12-25', 1],
            ['weekly', '2026-12-24', 2],
            ['biweekly', '2025-04-18', 19],
            ['biweekly', '2026-12-28', 1],
            ['biweekly', '2026-12-31', 1],
            ['semimonthly-15-last', '2026-01-15', 24],
            ['semimonthly-15-last', '2026-01-30', 23],
            ['semimonthly-15-last', '2026-12-31', 1],
            ['semimonthly-1-15', '2026-01-01', 24],
            ['semimonthly-1-15', '2026-01-15', 23],
            ['semimonthly-1-15', '2026-01-30', 22],
            ['semimonthly-1-15', '2026-12-15', 1],
            ['semimonthly-1-15', '2026-12-31', 1],
            ['monthly', '2026-01-31', 12],
            ['monthly', '2026-12-01', 1],
        ])('should count %s pay from %s as %i', (paySchedule, date, expected) => {
            const nextPaycheckDate = new Date(date);

            expect(calculatePaychecksRemaining({ paySchedule, nextPaycheckDate })).toBe(expected);
        });

        test.each<[PaySchedule, number]>([
            ['weekly', 7],
            ['biweekly', 14],
        ])('should match the %s pay dates, from any date', (paySchedule, days) => {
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
                expect(calculatePaychecksRemaining({ paySchedule, nextPaycheckDate })).toBe(
                    payDates,
                );

                time += MILLISECONDS_PER_DAY;
            }
        });
    });

    describe('isPaySchedule', () => {
        test.each(['', '26', 'fortnightly'])('should reject %j', (value) => {
            expect(isPaySchedule(value)).toBe(false);
        });
    });
});
