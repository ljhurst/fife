import { beforeAll, describe, expect, test, vi } from 'vitest';

// Alpine components are untyped here.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Component = any;

const components = vi.hoisted(() => new Map<string, () => Component>());

vi.mock('@/utils/alpine-components', () => ({
    register: (name: string, component: () => Component): void => {
        components.set(name, component);
    },
}));

beforeAll(async () => {
    await import('@/pages/work/_401k.client');
});

describe('maximize401kXData', () => {
    test('should show the percent needed, then clear it when a field is emptied', () => {
        const component = components.get('maximize401kXData')!();
        Object.assign(component.data, {
            annualSalary: '60000',
            annualContributionLimit: '19500',
            contributionsSoFar: '5000',
            paychecksPerYear: 26,
            paychecksRemaining: '10',
        });

        component.methods.on401kDetailsInput.bind(component)();

        expect(component.data.ceilContributionPercent).toBe(63);
        expect(component.data.breakdownTotal).toBe('$19,538.46');

        component.data.paychecksRemaining = '';
        component.methods.on401kDetailsInput.bind(component)();

        expect(component.data.ceilContributionPercent).toBeNull();
    });

    test.each([null, ''])('should show nothing when paychecks per year is %j', (value) => {
        const component = components.get('maximize401kXData')!();
        Object.assign(component.data, {
            annualSalary: '60000',
            annualContributionLimit: '19500',
            contributionsSoFar: '5000',
            paychecksPerYear: value,
            paychecksRemaining: '10',
        });

        component.methods.on401kDetailsInput.bind(component)();

        expect(component.methods.showMaximize401k.bind(component)()).toBe(false);
        expect(component.data.ceilContributionPercent).toBeNull();
    });
});
