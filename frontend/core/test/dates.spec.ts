import { describe, expect, test } from 'vitest';

import { addYears, latestDate } from '../src/dates.ts';

describe('dates', () => {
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
