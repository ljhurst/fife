import { describe, expect, test } from 'vitest';

import { addYears, firstDayOfNextYearFromDate, latestDate, weeksBetweenDates } from '#/dates.ts';

describe('dates', () => {
    describe('firstDayOfNextYearFromDate', () => {
        test('should return the first day of the next year', () => {
            const date = new Date('2023-03-31T00:00:00Z');
            const nextYearFirstDay = new Date('2024-01-01T00:00:00Z');
            expect(firstDayOfNextYearFromDate(date)).toEqual(nextYearFirstDay);
        });
    });

    describe('weeksBetweenDates', () => {
        test('should return the number of weeks between two dates', () => {
            const date1 = new Date('2023-03-31T00:00:00Z');
            const date2 = new Date('2024-03-31T00:00:00Z');
            const weeks = weeksBetweenDates(date1, date2);
            expect(weeks).toBeCloseTo(52.3, 0.1);
        });
    });

    describe('latestDate', () => {
        test('should return the latest date', () => {
            const date1 = new Date('2023-03-31T00:00:00Z');
            const date2 = new Date('2024-03-31T00:00:00Z');
            const latest = latestDate(date1, date2);
            expect(latest).toEqual(date2);
        });
    });
});

describe('addYears from a leap day', () => {
    test('should land on the last day of February', () => {
        expect(addYears(new Date('2024-02-29'), 1)).toEqual(new Date('2025-02-28'));
    });
});
