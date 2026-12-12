import { beforeAll, describe, expect, test, vi } from 'vitest';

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
        for (const name of ['loadLots', 'setLots', 'renderTables', 'closeImport']) {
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
});
