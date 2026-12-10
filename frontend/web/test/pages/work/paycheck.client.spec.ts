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
    await import('@/pages/work/_paycheck.client');
});

describe('paychecksRemainingXData', () => {
    test.each([null, ''])('should show nothing when the date is %j', (nextPaycheckDate) => {
        const component = components.get('paychecksRemainingXData')!();
        Object.assign(component.data, { paychecksPerYear: '26', nextPaycheckDate });

        component.methods.onPaychecksRemainingInput.bind(component)();

        expect(component.methods.showPaychecksRemaining.bind(component)()).toBe(false);
        expect(component.data.paychecksRemaining).toBeNull();
    });

    test('should show nothing for an unsupported pay frequency', () => {
        const component = components.get('paychecksRemainingXData')!();
        Object.assign(component.data, { paychecksPerYear: '13', nextPaycheckDate: '2025-04-18' });

        component.methods.onPaychecksRemainingInput.bind(component)();

        expect(component.data.paychecksRemaining).toBeNull();
    });

    test('should count the paychecks left from a date', () => {
        const component = components.get('paychecksRemainingXData')!();
        Object.assign(component.data, { paychecksPerYear: '26', nextPaycheckDate: '2025-04-18' });

        component.methods.onPaychecksRemainingInput.bind(component)();

        expect(component.data.paychecksRemaining).toBe(19);
    });
});
