import { describe, expect, test } from 'vitest';

import {
    createESPPPlanInput,
    parsePlanInput,
    toPlanInput,
    type ESPPPlanInput,
} from '@/pages/work/_espp.plan-form';

const INPUT: ESPPPlanInput = {
    name: ' Nike ESPP ',
    symbol: ' nke ',
    discountPercent: '15',
    lookback: true,
};

describe('parsePlanInput', () => {
    test('should trim, capitalise the symbol and turn the discount into a rate', () => {
        expect(parsePlanInput(INPUT)).toEqual({
            name: 'Nike ESPP',
            symbol: 'NKE',
            discountRate: 0.15,
            lookback: true,
        });
    });

    test('should keep a chosen No', () => {
        expect(parsePlanInput({ ...INPUT, lookback: false })!.lookback).toBe(false);
    });

    test('should allow a plan with no discount', () => {
        expect(parsePlanInput({ ...INPUT, discountPercent: '0' })!.discountRate).toBe(0);
    });

    test.each([
        { name: ' ' },
        { symbol: '' },
        { discountPercent: '' },
        { discountPercent: '16' },
        { discountPercent: '-1' },
        { lookback: undefined },
    ])('should reject %j', (change) => {
        expect(parsePlanInput({ ...INPUT, ...change })).toBeUndefined();
    });

    test('should start with nothing filled in', () => {
        expect(parsePlanInput(createESPPPlanInput())).toBeUndefined();
    });

    test('should round-trip a saved plan through the form', () => {
        const plan = { id: '1', ...parsePlanInput({ ...INPUT, discountPercent: '7' })! };

        expect(toPlanInput(plan).discountPercent).toBe('7');
        expect({ id: '1', ...parsePlanInput(toPlanInput(plan))! }).toEqual(plan);
    });
});
