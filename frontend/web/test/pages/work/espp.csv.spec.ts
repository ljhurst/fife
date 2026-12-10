import { describe, expect, test } from 'vitest';

import { csvToJson, read } from '@/pages/work/_espp.csv';

describe('data', () => {
    describe('csvToJson', () => {
        test('should convert CSV to JSON', () => {
            const csvString = 'name,age\nJohn,30\nDoe,25';
            const expectedJson = [
                { name: 'John', age: '30' },
                { name: 'Doe', age: '25' },
            ];

            expect(csvToJson(csvString)).toEqual(expectedJson);
        });

        test('should handle missing values', () => {
            const csvString = 'name,age\nJohn,30\nDoe';
            const expectedJson = [{ name: 'John', age: '30' }, { name: 'Doe' }];

            expect(csvToJson(csvString)).toEqual(expectedJson);
        });

        test('should handle empty CSV', () => {
            const csvString = '';
            const expectedJson: object[] = [];

            expect(csvToJson(csvString)).toEqual(expectedJson);
        });

        test('should handle CSV with only headers', () => {
            const csvString = 'name,age';
            const expectedJson: object[] = [];

            expect(csvToJson(csvString)).toEqual(expectedJson);
        });
    });
});

describe('file', () => {
    describe('read', () => {
        test('should read a file', async () => {
            const fileContent = 'Hello, World!';
            const mockFile = new File([fileContent], 'filename.txt', { type: 'text/plain' });

            const content = await read(mockFile);

            expect(content).toBeDefined();
            expect(content).toEqual(fileContent);
        });
    });
});
