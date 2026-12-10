import { beforeAll, describe, expect, test, vi } from 'vitest';

// Alpine components are untyped here.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Component = any;

const components = vi.hoisted(() => new Map<string, () => Component>());
const api = vi.hoisted(() => ({ list: vi.fn(), create: vi.fn(), remove: vi.fn() }));

vi.mock('@/utils/alpine-components', () => ({
    register: (name: string, component: () => Component): void => {
        components.set(name, component);
    },
}));
vi.mock('@/api/resources/espp-lot', () => api);

beforeAll(async () => {
    await import('@/pages/work/_espp.client');
});

describe('purchaseTableXData', () => {
    test('should save the form as a typed lot, then reload the table', async () => {
        const component = components.get('purchaseTableXData')!();
        component.data.user = { id: 'user123' };
        component.data.newESPPLot = {
            grantDate: '2023-01-01',
            purchaseDate: '2023-06-30',
            offerStartPrice: '150',
            offerEndPrice: '160',
            purchasePrice: '127.5',
            shares: '10',
        };
        api.list.mockResolvedValue([]);

        await component.methods.saveNewLot.bind(component)();

        expect(api.create).toHaveBeenCalledWith('user123', {
            grantDate: new Date('2023-01-01'),
            purchaseDate: new Date('2023-06-30'),
            offerStartPrice: 150,
            offerEndPrice: 160,
            purchasePrice: 127.5,
            shares: 10,
        });
        expect(api.list).toHaveBeenCalledWith('user123');
    });
});
