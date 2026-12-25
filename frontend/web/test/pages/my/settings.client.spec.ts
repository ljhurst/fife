import { beforeAll, beforeEach, describe, expect, test, vi } from 'vitest';

// Alpine components are untyped here.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Component = any;

const components = vi.hoisted(() => new Map<string, () => Component>());
const update = vi.hoisted(() => vi.fn());

vi.mock('@/ui/alpine', () => ({
    register: (name: string, component: () => Component): void => {
        components.set(name, component);
    },
}));
const get = vi.hoisted(() => vi.fn());

vi.mock('@/api/resources/user', () => ({
    get,
    update,
    UserNotFoundError: class extends Error {},
}));
vi.mock('@/auth', () => ({
    getCurrentUser: async (): Promise<object> => ({ id: 'user123' }),
}));

beforeAll(async () => {
    await import('@/pages/my/_settings.client');
});

beforeEach(() => {
    update.mockReset();
});

describe('settingsXData', () => {
    test('should not save without a pay schedule', async () => {
        const component = components.get('settingsXData')!();
        component.data.annualSalary = '100000';

        expect(component.methods.isSaveDisabled.bind(component)()).toBe(true);

        await component.methods.saveSettings.bind(component)();

        expect(update).not.toHaveBeenCalled();
    });

    test('should save the salary and pay schedule', async () => {
        const component = components.get('settingsXData')!();
        Object.assign(component.data, { annualSalary: '100000', paySchedule: 'biweekly' });

        expect(component.methods.isSaveDisabled.bind(component)()).toBe(false);

        await component.methods.saveSettings.bind(component)();

        expect(update).toHaveBeenCalledWith('user123', {
            finance: { annualSalary: 100000, paySchedule: 'biweekly' },
        });
    });

    test('should save tax rates as fractions, without the finance section', async () => {
        const component = components.get('settingsXData')!();
        get.mockResolvedValue({ settings: {} });
        await component.methods.init.bind(component)();
        Object.assign(component.data.taxRates, { federalOrdinary: '32', state: '8.75' });

        await component.methods.saveTaxRates.bind(component)();

        expect(update).toHaveBeenCalledWith('user123', {
            tax: { federalOrdinary: 0.32, federalLongTerm: 0.15, state: 0.0875, local: 0 },
        });
    });

    test('should not offer to save tax rates that failed to load', async () => {
        const component = components.get('settingsXData')!();
        get.mockRejectedValue(new Error('offline'));

        await component.methods.init.bind(component)();

        expect(component.methods.isTaxSaveDisabled.bind(component)()).toBe(true);
    });

    test.each(['', '-1', '101'])('should not save a tax rate of %j', async (value) => {
        const component = components.get('settingsXData')!();
        component.data.taxRates.state = value;

        expect(component.methods.isTaxSaveDisabled.bind(component)()).toBe(true);

        await component.methods.saveTaxRates.bind(component)();

        expect(update).not.toHaveBeenCalled();
    });
});
