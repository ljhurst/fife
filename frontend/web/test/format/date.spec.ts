import { describe, expect, test } from 'vitest';

import { formatDateYYYYMMDD } from '@/format/date';

describe('date', () => {
    describe('formatDateYYYYMMDD', () => {
        test('should format date to YYYY-MM-DD', () => {
            const date = new Date('2023-03-31T00:00:00Z');
            const formattedDate = formatDateYYYYMMDD(date);
            expect(formattedDate).toBe('2023-03-31');
        });
    });
});
