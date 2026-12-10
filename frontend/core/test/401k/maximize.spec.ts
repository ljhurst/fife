import { describe, test, expect } from 'vitest';

import { calculateMaximize401k } from '#/index.ts';

describe('401k maximize', () => {
    describe('calculateMaximize401k', () => {
        test('should calculate all breakdown values correctly', () => {
            const input = {
                annualSalary: 60000,
                annualContributionLimit: 19500,
                contributionsSoFar: 5000,
                paySchedule: 'biweekly' as const,
                paychecksRemaining: 10,
            };

            const breakdown = calculateMaximize401k(input);

            expect(breakdown.remainingContribution).toBe(14500);
            expect(breakdown.contributionPerPaycheck).toBe(1450);
            expect(breakdown.salaryPerPaycheck).toBeCloseTo(2307.69, 2);
            expect(breakdown.rawPercentage).toBeCloseTo(62.83, 2);
            expect(breakdown.ceiledPercentage).toBe(63);
            expect(breakdown.totalWithCeiledPercent).toBeCloseTo(19538.46, 2);
        });

        test('should handle edge case with no remaining paychecks', () => {
            const input = {
                annualSalary: 60000,
                annualContributionLimit: 19500,
                contributionsSoFar: 5000,
                paySchedule: 'biweekly' as const,
                paychecksRemaining: 1,
            };

            const breakdown = calculateMaximize401k(input);

            expect(breakdown.remainingContribution).toBe(14500);
            expect(breakdown.contributionPerPaycheck).toBe(14500);
        });
    });
});
