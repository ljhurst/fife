import { describe, expect, test } from 'vitest';

import { hasAllValues } from '@/utils/form';

describe('form', () => {
    describe('hasAllValues', () => {
        test('should be true when every number and date is real', () => {
            expect(hasAllValues({ count: 0, date: new Date('2025-04-18') })).toBe(true);
        });

        test.each([{ count: NaN }, { date: new Date('') }])(
            'should be false for the unparsed value in %o',
            (input) => {
                expect(hasAllValues(input)).toBe(false);
            },
        );
    });
});
