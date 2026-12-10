import { beforeAll, beforeEach, describe, expect, test, vi } from 'vitest';

// Alpine components are untyped here.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Component = any;

const components = vi.hoisted(() => new Map<string, () => Component>());
const update = vi.hoisted(() => vi.fn());

vi.mock('@/utils/alpine-components', () => ({
    register: (name: string, component: () => Component): void => {
        components.set(name, component);
    },
}));
vi.mock('@/api/resources/user', () => ({ get: vi.fn(), update }));
vi.mock('@/utils/auth', () => ({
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
});
