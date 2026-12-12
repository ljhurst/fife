import { beforeAll, describe, expect, test, vi } from 'vitest';

import { browserStore } from '@/store/browser';

// Alpine components are untyped here.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Component = any;

const components = vi.hoisted(() => new Map<string, () => Component>());
const api = vi.hoisted(() => ({ list: vi.fn(), create: vi.fn(), remove: vi.fn() }));

vi.mock('@/ui/alpine', () => ({
    register: (name: string, component: () => Component): void => {
        components.set(name, component);
    },
}));
const planApi = vi.hoisted(() => ({
    list: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
}));
vi.mock('@/api/resources/espp-lot', () => api);
vi.mock('@/api/resources/espp-plan', () => planApi);

const PLAN = { name: 'Nike ESPP', symbol: 'NKE', discountRate: 0.15, lookback: true };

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
        component.data.selectedPlanId = 'plan1';
        api.list.mockResolvedValue([]);
        planApi.list.mockResolvedValue([]);

        await component.methods.saveNewLot.bind(component)();

        expect(api.create).toHaveBeenCalledWith({
            grantDate: new Date('2023-01-01'),
            purchaseDate: new Date('2023-06-30'),
            offerStartPrice: 150,
            offerEndPrice: 160,
            purchasePrice: 127.5,
            shares: 10,
            planId: 'plan1',
        });
        expect(api.list).toHaveBeenCalled();
    });

    test('should preview a CSV and save only when confirmed', async () => {
        localStorage.clear();
        const component = components.get('purchaseTableXData')!();
        const csv = [
            'grantDate,purchaseDate,offerStartPrice,offerEndPrice,purchasePrice,shares',
            '2023-04-01,2023-09-30,100,110,85,10',
            '2023-04-01,2023-09-30,100,110,oops,10',
        ].join('\n');
        const upload = new CustomEvent('upload', { detail: new File([csv], 'lots.csv') });
        const methods = component.methods;
        await browserStore().createPlan(PLAN);
        component.data.plans = await browserStore().listPlans();
        for (const name of ['load', 'setLots', 'renderTables', 'closeImport']) {
            methods[name] = methods[name].bind(component);
        }

        await methods.onFileUpload.bind(component)(upload);

        expect(component.data.importPreview.unreadableLines).toEqual([3]);
        expect(localStorage.getItem('espp-lots')).toBeNull();

        await methods.confirmImport.bind(component)();

        expect(component.data.importPreview).toBeNull();
        expect(component.data.displayPurchases).toHaveLength(1);

        await methods.onFileUpload.bind(component)(upload);

        expect(component.data.importPreview.duplicates).toBe(1);
        expect(component.data.importPreview.lots).toEqual([]);
    });

    test('should not offer an import when saved lots cannot be read', async () => {
        localStorage.setItem('espp-lots', 'not json');
        const component = components.get('purchaseTableXData')!();
        const upload = new CustomEvent('upload', { detail: new File(['a\n1'], 'lots.csv') });

        await component.methods.onFileUpload.bind(component)(upload);

        expect(component.data.importPreview).toBeNull();
        expect(component.data.importError).toBe('The file could not be imported.');
    });

    test('should ask before a discount change recalculates lots', async () => {
        localStorage.clear();
        await browserStore().createPlan(PLAN);
        const component = components.get('purchaseTableXData')!();
        const methods = component.methods;
        for (const name of ['load', 'setLots', 'renderTables']) {
            methods[name] = methods[name].bind(component);
        }
        await methods.load();
        const planId = component.data.plans[0].id;
        component.data.lotCounts = { [planId]: 2 };
        component.data.planForm = {
            planId,
            input: { name: 'Nike ESPP', symbol: 'NKE', discountPercent: '10', lookback: true },
        };
        const confirmed = vi.fn().mockReturnValueOnce(false).mockReturnValue(true);
        vi.stubGlobal('confirm', confirmed);

        await methods.savePlan.bind(component)();
        expect((await browserStore().listPlans())[0]!.discountRate).toBe(0.15);

        await methods.savePlan.bind(component)();
        expect((await browserStore().listPlans())[0]!.discountRate).toBe(0.1);
        expect(confirmed).toHaveBeenCalledTimes(2);
        vi.unstubAllGlobals();
    });
});
