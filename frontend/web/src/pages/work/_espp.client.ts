import {
    DEFAULT_TAX_RATES,
    type ESPPLot,
    type ESPPPlan,
    ESPPTaxOutcome,
    type TaxRates,
} from '@fife/core';

import type { CurrentUser } from '@/auth';
import { getCurrentUser } from '@/auth';
import { csvToJson, read } from '@/pages/work/_espp.csv';
import {
    createESPPPurchaseInput,
    parseLotInput,
    type ESPPPurchaseInput,
} from '@/pages/work/_espp.form';
import { previewImport, type ImportPreview } from '@/pages/work/_espp.import';
import {
    createPlansData,
    planMethods,
    type PlanMethods,
    type PlansData,
} from '@/pages/work/_espp.plans';
import {
    convertLotsToUIState,
    convertSalesToUIState,
    type ESPPPurchaseTaxesUI,
    type ESPPSaleTaxesUI,
} from '@/pages/work/_espp.view';
import { browserStore } from '@/store/browser';
import { storeFor } from '@/store/for-user';
import { loadTaxRates, TaxRatesSource } from '@/store/tax-rates';
import { register } from '@/ui/alpine';
import { isLastElement } from '@/ui/array';
import { ESPPTab } from '@/ui/espp-tab';
import { describeTaxRates } from '@/ui/tax-rates';
import type { XData } from '@/ui/x-data';

type PurchaseTableXData = XData<
    {
        user: CurrentUser | null;
        activeTab: ESPPTab;
        symbols: string[];
        marketPrices: Record<string, string>;
        taxRates: TaxRates;
        taxRatesSource: TaxRatesSource;
        selectedPlanId: string;
        lots: ESPPLot[];
        displayPurchases: ESPPPurchaseTaxesUI[];
        displaySales: ESPPSaleTaxesUI[];
        outcomeClasses: Record<ESPPTaxOutcome, string>;
        isNewLotModalActive: boolean;
        newESPPLot: ESPPPurchaseInput;
        canSaveNewLot: boolean;
        isSavingNewLot: boolean;
        isLoadingESPPLots: boolean;
        loadError: string;
        importPreview: ImportPreview | null;
        isImporting: boolean;
        importError: string;
    } & PlansData,
    {
        isLastElement: typeof isLastElement;
        init: () => Promise<void>;
        load: () => Promise<void>;
        setLots: (lots: ESPPLot[]) => void;
        renderTables: () => void;
        taxRatesSummary: () => string;
        onFileUpload: (event: CustomEvent) => Promise<void>;
        confirmImport: () => Promise<void>;
        closeImport: () => void;
        clearBrowserData: () => Promise<void>;
        onMarketPriceInput: () => void;
        openNewLotModal: () => void;
        closeNewLotModal: () => void;
        onNewLotInput: () => void;
        saveNewLot: () => Promise<void>;
        toggleActions: (event: PointerEvent) => void;
        closeActions: () => void;
        toggleDetails: (event: PointerEvent) => void;
        deleteLot: (event: PointerEvent) => Promise<void>;
        findPurchaseId: (event: PointerEvent, selector: string) => string;
        findPurchaseById: (purchaseId: string) => ESPPPurchaseTaxesUI;
    } & PlanMethods
>;

function purchaseTableXData(): PurchaseTableXData {
    return {
        data: {
            user: null,
            activeTab: ESPPTab.LOTS,
            symbols: [],
            marketPrices: {},
            taxRates: DEFAULT_TAX_RATES,
            taxRatesSource: TaxRatesSource.DEFAULT,
            selectedPlanId: '',
            ...createPlansData(),
            lots: [],
            displayPurchases: [],
            displaySales: [],
            outcomeClasses: {
                [ESPPTaxOutcome.GOOD]: 'has-background-danger-dark',
                [ESPPTaxOutcome.BETTER]: 'has-background-warning-dark',
                [ESPPTaxOutcome.BEST]: 'has-background-success-dark',
            },
            isNewLotModalActive: false,
            newESPPLot: createESPPPurchaseInput(),
            canSaveNewLot: false,
            isSavingNewLot: false,
            isLoadingESPPLots: false,
            loadError: '',
            importPreview: null,
            isImporting: false,
            importError: '',
        },
        methods: {
            ...planMethods,
            isLastElement,
            async init(this: PurchaseTableXData): Promise<void> {
                this.data.user = await getCurrentUser();

                await this.methods.load.bind(this)();
            },
            async load(this: PurchaseTableXData): Promise<void> {
                try {
                    this.data.isLoadingESPPLots = true;
                    this.data.loadError = '';
                    const store = storeFor(this.data.user);
                    const [plans, lots, tax] = await Promise.all([
                        store.listPlans(),
                        store.listLots(),
                        loadTaxRates(this.data.user),
                    ]);
                    this.data.taxRates = tax.rates;
                    this.data.taxRatesSource = tax.source;
                    this.data.plans = plans;
                    this.methods.setLots.bind(this)(lots);
                } catch (error) {
                    console.error('Error loading ESPP plans and lots:', error);
                    this.data.loadError = 'Your plans and lots could not be loaded.';
                } finally {
                    this.data.isLoadingESPPLots = false;
                }
            },
            setLots(this: PurchaseTableXData, lots: ESPPLot[]): void {
                this.data.lots = lots;
                this.methods.renderTables.bind(this)();
            },
            renderTables(this: PurchaseTableXData): void {
                const { lots, plans, marketPrices, taxRates } = this.data;

                this.data.symbols = [...new Set(plans.map(({ symbol }) => symbol))];
                this.data.lotCounts = Object.fromEntries(
                    plans.map(({ id }) => [id, lots.filter((lot) => lot.planId === id).length]),
                );
                this.data.displayPurchases = convertLotsToUIState(
                    lots,
                    plans,
                    marketPrices,
                    taxRates,
                );
                this.data.displaySales = convertSalesToUIState(lots, plans, taxRates);
            },
            taxRatesSummary(this: PurchaseTableXData): string {
                return describeTaxRates(this.data.taxRates);
            },
            async onFileUpload(this: PurchaseTableXData, event: CustomEvent): Promise<void> {
                if (!event.detail) {
                    return;
                }

                try {
                    this.data.importError = '';
                    const records = csvToJson(await read(event.detail));
                    // Read fresh: the table may not have loaded, and would hide duplicates.
                    const saved = await storeFor(this.data.user).listLots();
                    this.data.selectedPlanId = _onlyPlanId(this.data.plans);
                    this.data.importPreview = previewImport(records, saved);
                } catch (error) {
                    console.error('Error reading ESPP import:', error);
                    this.data.importError = 'The file could not be imported.';
                }
            },
            async confirmImport(this: PurchaseTableXData): Promise<void> {
                const planId = this.data.selectedPlanId;
                const lots = this.data.importPreview?.lots ?? [];

                if (!planId) {
                    return;
                }

                try {
                    this.data.isImporting = true;
                    await storeFor(this.data.user).createLots(
                        lots.map((lot) => ({ ...lot, planId })),
                    );
                    this.methods.closeImport.bind(this)();
                } catch (error) {
                    console.error('Error importing ESPP lots:', error);
                    this.data.importError =
                        'Not every lot was saved. Import the file again to add the rest.';
                    this.data.importPreview = null;
                } finally {
                    this.data.isImporting = false;
                    await this.methods.load.bind(this)();
                }
            },
            closeImport(this: PurchaseTableXData): void {
                this.data.importPreview = null;
                this.data.importError = '';
            },
            async clearBrowserData(this: PurchaseTableXData): Promise<void> {
                if (!confirm('Delete every ESPP plan and lot saved in this browser?')) {
                    return;
                }

                await browserStore().clear();
                await this.methods.load.bind(this)();
            },
            onMarketPriceInput(this: PurchaseTableXData): void {
                this.methods.renderTables.bind(this)();
            },
            openNewLotModal(this: PurchaseTableXData): void {
                this.data.selectedPlanId = _onlyPlanId(this.data.plans);
                this.data.canSaveNewLot = false;
                this.data.isNewLotModalActive = true;
            },
            closeNewLotModal(this: PurchaseTableXData): void {
                this.data.isNewLotModalActive = false;
                this.data.newESPPLot = createESPPPurchaseInput();
            },
            onNewLotInput(this: PurchaseTableXData): void {
                this.data.canSaveNewLot =
                    !!this.data.selectedPlanId && parseLotInput(this.data.newESPPLot) !== undefined;
            },
            async saveNewLot(this: PurchaseTableXData): Promise<void> {
                const lot = parseLotInput(this.data.newESPPLot);

                const planId = this.data.selectedPlanId;

                if (!lot || !planId) {
                    return;
                }

                try {
                    this.data.isSavingNewLot = true;

                    await storeFor(this.data.user).createLots([{ ...lot, planId }]);

                    await this.methods.load.bind(this)();
                    this.methods.closeNewLotModal.bind(this)();
                } catch (error) {
                    console.error('Error creating new ESPP lot:', error);
                } finally {
                    this.data.isSavingNewLot = false;
                }
            },
            toggleActions(this: PurchaseTableXData, event: PointerEvent): void {
                const selectedPurchaseId = this.methods.findPurchaseId.bind(this)(
                    event,
                    'button[data-purchase-id]',
                );

                const selectedPurchase =
                    this.methods.findPurchaseById.bind(this)(selectedPurchaseId);

                this.data.displayPurchases.forEach((purchase) => {
                    if (purchase !== selectedPurchase) {
                        purchase.uiState.isActionsOpen = false;
                    }
                });

                selectedPurchase.uiState.isActionsOpen = !selectedPurchase.uiState.isActionsOpen;
            },
            closeActions(this: PurchaseTableXData): void {
                this.data.displayPurchases.forEach((purchase) => {
                    purchase.uiState.isActionsOpen = false;
                });
            },
            toggleDetails(this: PurchaseTableXData, event: PointerEvent): void {
                const selectedPurchaseId = this.methods.findPurchaseId.bind(this)(
                    event,
                    'a[data-purchase-id]',
                );

                const selectedPurchase =
                    this.methods.findPurchaseById.bind(this)(selectedPurchaseId);

                selectedPurchase.uiState.isDetailsOpen = !selectedPurchase.uiState.isDetailsOpen;
                selectedPurchase.uiState.isActionsOpen = false;
            },
            async deleteLot(this: PurchaseTableXData, event: PointerEvent): Promise<void> {
                if (!confirm('Are you sure you want to delete this ESPP lot?')) {
                    return;
                }

                const selectedPurchaseId = this.methods.findPurchaseId.bind(this)(
                    event,
                    'a[data-purchase-id]',
                );
                const selectedPurchase =
                    this.methods.findPurchaseById.bind(this)(selectedPurchaseId);

                try {
                    selectedPurchase.uiState.isActionsOpen = false;
                    selectedPurchase.uiState.isDeleting = true;

                    await storeFor(this.data.user).removeLot(selectedPurchaseId);

                    const remainingLots = this.data.lots.filter(
                        (lot) => lot.id !== selectedPurchaseId,
                    );
                    this.methods.setLots.bind(this)(remainingLots);
                } catch (error) {
                    console.error('Error deleting ESPP lot:', error);
                } finally {
                    selectedPurchase.uiState.isDeleting = false;
                }
            },
            findPurchaseId(
                this: PurchaseTableXData,
                event: PointerEvent,
                selector: string,
            ): string {
                const eventTarget = event.target as HTMLElement;
                const button = eventTarget?.closest(selector) as HTMLElement | null;

                const selectedPurchaseId = button?.dataset.purchaseId;

                if (!selectedPurchaseId) {
                    throw new Error('Purchase ID not found in button data attribute');
                }

                return selectedPurchaseId;
            },
            findPurchaseById(this: PurchaseTableXData, purchaseId: string): ESPPPurchaseTaxesUI {
                const selectedPurchase = this.data.displayPurchases.find(
                    (purchase) => purchase.id === purchaseId,
                );

                if (!selectedPurchase) {
                    throw new Error(`Purchase with ID ${purchaseId} not found`);
                }

                return selectedPurchase;
            },
        },
    };
}

register('purchaseTableXData', purchaseTableXData);

function _onlyPlanId(plans: ESPPPlan[]): string {
    return plans.length === 1 ? plans[0]!.id : '';
}
