import { type ESPPLot, ESPPTaxOutcome } from '@fife/core';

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
    convertLotsToUIState,
    convertSalesToUIState,
    type ESPPPurchaseTaxesUI,
    type ESPPSaleTaxesUI,
} from '@/pages/work/_espp.view';
import { accountStore } from '@/store/account';
import { browserStore } from '@/store/browser';
import type { ESPPStore } from '@/store/espp-store';
import { register } from '@/ui/alpine';
import { isLastElement } from '@/ui/array';
import { ESPPTab } from '@/ui/espp-tab';
import type { XData } from '@/ui/x-data';

type PurchaseTableXData = XData<
    {
        user: CurrentUser | null;
        activeTab: ESPPTab;
        nkeMarketPrice: string;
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
    },
    {
        isLastElement: typeof isLastElement;
        init: () => Promise<void>;
        loadLots: () => Promise<void>;
        setLots: (lots: ESPPLot[]) => void;
        renderTables: () => void;
        onFileUpload: (event: CustomEvent) => Promise<void>;
        confirmImport: () => Promise<void>;
        closeImport: () => void;
        clearBrowserLots: () => Promise<void>;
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
    }
>;

function purchaseTableXData(): PurchaseTableXData {
    return {
        data: {
            user: null,
            activeTab: ESPPTab.LOTS,
            nkeMarketPrice: '',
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
            isLastElement,
            async init(this: PurchaseTableXData): Promise<void> {
                this.data.user = await getCurrentUser();

                await this.methods.loadLots.bind(this)();
            },
            async loadLots(this: PurchaseTableXData): Promise<void> {
                try {
                    this.data.isLoadingESPPLots = true;
                    this.data.loadError = '';
                    this.methods.setLots.bind(this)(await _store(this.data.user).listLots());
                } catch (error) {
                    console.error('Error loading ESPP lots:', error);
                    this.data.loadError = 'Your lots could not be loaded.';
                } finally {
                    this.data.isLoadingESPPLots = false;
                }
            },
            setLots(this: PurchaseTableXData, lots: ESPPLot[]): void {
                this.data.lots = lots;
                this.methods.renderTables.bind(this)();
            },
            renderTables(this: PurchaseTableXData): void {
                const marketPrice = parseFloat(this.data.nkeMarketPrice);

                this.data.displayPurchases = convertLotsToUIState(
                    this.data.lots,
                    isNaN(marketPrice) ? undefined : marketPrice,
                );
                this.data.displaySales = convertSalesToUIState(this.data.lots);
            },
            async onFileUpload(this: PurchaseTableXData, event: CustomEvent): Promise<void> {
                if (!event.detail) {
                    return;
                }

                try {
                    this.data.importError = '';
                    const records = csvToJson(await read(event.detail));
                    // Read fresh: the table may not have loaded, and would hide duplicates.
                    const saved = await _store(this.data.user).listLots();
                    this.data.importPreview = previewImport(records, saved);
                } catch (error) {
                    console.error('Error reading ESPP import:', error);
                    this.data.importError = 'The file could not be imported.';
                }
            },
            async confirmImport(this: PurchaseTableXData): Promise<void> {
                const lots = this.data.importPreview?.lots ?? [];

                try {
                    this.data.isImporting = true;
                    await _store(this.data.user).createLots(lots);
                    this.methods.closeImport.bind(this)();
                } catch (error) {
                    console.error('Error importing ESPP lots:', error);
                    this.data.importError =
                        'Not every lot was saved. Import the file again to add the rest.';
                    this.data.importPreview = null;
                } finally {
                    this.data.isImporting = false;
                    await this.methods.loadLots.bind(this)();
                }
            },
            closeImport(this: PurchaseTableXData): void {
                this.data.importPreview = null;
                this.data.importError = '';
            },
            async clearBrowserLots(this: PurchaseTableXData): Promise<void> {
                if (!confirm('Delete every ESPP lot saved in this browser?')) {
                    return;
                }

                await browserStore().clear();
                await this.methods.loadLots.bind(this)();
            },
            onMarketPriceInput(this: PurchaseTableXData): void {
                this.methods.renderTables.bind(this)();
            },
            openNewLotModal(this: PurchaseTableXData): void {
                this.data.isNewLotModalActive = true;
            },
            closeNewLotModal(this: PurchaseTableXData): void {
                this.data.isNewLotModalActive = false;
                this.data.newESPPLot = createESPPPurchaseInput();
            },
            onNewLotInput(this: PurchaseTableXData): void {
                this.data.canSaveNewLot = parseLotInput(this.data.newESPPLot) !== undefined;
            },
            async saveNewLot(this: PurchaseTableXData): Promise<void> {
                const lot = parseLotInput(this.data.newESPPLot);

                if (!lot) {
                    return;
                }

                try {
                    this.data.isSavingNewLot = true;

                    await _store(this.data.user).createLots([lot]);

                    await this.methods.loadLots.bind(this)();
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

                    await _store(this.data.user).removeLot(selectedPurchaseId);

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

function _store(user: CurrentUser | null): ESPPStore {
    return user ? accountStore(user.id) : browserStore();
}
