import {
    calculateDiscountAmount,
    calculateSaleOutcome,
    calculateScenario,
    type ESPPDisposition,
    ESPPDispositionName,
    type ESPPDispositions,
    type ESPPGains,
    type ESPPLot,
    type ESPPPlan,
    type ESPPTaxes,
    ESPPTaxOutcome,
    type TaxRates,
} from '@fife/core';

import { formatDateYYYYMMDD } from '@/format/date';
import { formatUSD, round } from '@/format/number';
import { sortArrayOfObjectsByKey } from '@/ui/array';
import { type TableRowUIState } from '@/ui/table-row-state';

// A lot has a discount before there is any price to measure a market gain against.
type KnownGains = Pick<ESPPGains, 'discountAmount'> & Partial<ESPPGains>;

interface ESPPDetailsUI {
    label: string;
    amount: string;
}

interface ESPPGainsUI {
    discountAmount: string;
    market: string | undefined;
    total: string | undefined;
    details: ESPPDetailsUI[];
}

interface ESPPTaxesUI {
    ordinaryIncome: string;
    stcg: string;
    ltcg: string;
    total: string;
    details: ESPPDetailsUI[];
    lossCarryforward: string | undefined;
}

interface ESPPDispositionUI {
    name: ESPPDispositionName;
    taxes: ESPPTaxesUI;
    outcome: ESPPTaxOutcome;
}

interface ESPPDispositionsUI {
    disqualifyingSTCG: ESPPDispositionUI;
    disqualifyingLTCG: ESPPDispositionUI;
    qualifying: ESPPDispositionUI;
}

interface ESPPPurchaseTaxesUI {
    id: string;
    symbol: string;
    grantDate: string;
    purchaseDate: string;
    offerStartPrice: string;
    offerEndPrice: string;
    purchasePrice: string;
    shares: string;
    gains: ESPPGainsUI;
    dispositions: ESPPDispositionsUI | undefined;
    uiState: TableRowUIState;
}

interface ESPPSaleTaxesUI {
    id: string;
    date: string;
    price: string;
    shares: string;
    purchase: {
        purchaseDate: string;
        purchasePrice: string;
    };
    gains: ESPPGainsUI;
    disposition: ESPPDispositionUI;
    uiState: TableRowUIState;
}

function convertLotsToUIState(
    lots: ESPPLot[],
    plans: ESPPPlan[],
    marketPrices: Record<string, string>,
    rates: TaxRates,
): ESPPPurchaseTaxesUI[] {
    const lotsUIState = lots.map((lot) => {
        const plan = plans.find(({ id }) => id === lot.planId);
        const marketPrice = plan ? parseFloat(marketPrices[plan.symbol] ?? '') : NaN;
        const scenario =
            plan && !Number.isNaN(marketPrice)
                ? calculateScenario(lot, plan, marketPrice, rates)
                : undefined;

        return {
            id: lot.id,
            symbol: plan?.symbol ?? '',
            grantDate: formatDateYYYYMMDD(lot.grantDate),
            purchaseDate: formatDateYYYYMMDD(lot.purchaseDate),
            offerStartPrice: formatUSD(lot.offerStartPrice),
            offerEndPrice: formatUSD(lot.offerEndPrice),
            purchasePrice: formatUSD(lot.purchasePrice),
            shares: round(lot.shares, 4).toString(),
            gains: _convertGainsToUI(
                scenario?.gains ?? { discountAmount: calculateDiscountAmount(lot) },
            ),
            dispositions: scenario ? _convertDisposistionsToUI(scenario.dispositions) : undefined,
            uiState: _createRowUIState(),
        };
    });

    return sortArrayOfObjectsByKey(lotsUIState, 'grantDate');
}

function convertSalesToUIState(
    lots: ESPPLot[],
    plans: ESPPPlan[],
    rates: TaxRates,
): ESPPSaleTaxesUI[] {
    const salesUIState = lots.flatMap((lot) => {
        const plan = plans.find(({ id }) => id === lot.planId);

        if (!plan) {
            return [];
        }

        return lot.sales.map((sale) => {
            const { gains, disposition } = calculateSaleOutcome(lot, plan, sale, rates);

            return {
                id: sale.id,
                date: formatDateYYYYMMDD(sale.date),
                price: formatUSD(sale.price),
                shares: round(sale.shares, 4).toString(),
                purchase: {
                    purchaseDate: formatDateYYYYMMDD(lot.purchaseDate),
                    purchasePrice: formatUSD(lot.purchasePrice),
                },
                gains: _convertGainsToUI(gains),
                disposition: _convertDisposistionToUI(disposition),
                uiState: _createRowUIState(),
            };
        });
    });

    return sortArrayOfObjectsByKey(salesUIState, 'date');
}

export { convertLotsToUIState, convertSalesToUIState };
export type { ESPPPurchaseTaxesUI, ESPPSaleTaxesUI, ESPPTaxesUI };

function _createRowUIState(): TableRowUIState {
    return {
        isDetailsOpen: false,
        isActionsOpen: false,
        isDeleting: false,
    };
}

function _convertGainsToUI(gains: KnownGains): ESPPGainsUI {
    return {
        discountAmount: formatUSD(gains.discountAmount),
        market: gains.market !== undefined ? formatUSD(gains.market) : undefined,
        total: gains.total !== undefined ? formatUSD(gains.total) : undefined,
        details: _convertGainsToDetailsUI(gains),
    };
}

function _convertGainsToDetailsUI(gains: KnownGains): ESPPDetailsUI[] {
    const details: ESPPDetailsUI[] = [];

    if (gains.discountAmount) {
        details.push({
            label: 'Discount',
            amount: formatUSD(gains.discountAmount),
        });
    }

    if (gains.market) {
        details.push({
            label: 'Market',
            amount: formatUSD(gains.market),
        });
    }

    return details;
}

function _convertDisposistionsToUI(dispositions: ESPPDispositions): ESPPDispositionsUI {
    return {
        disqualifyingSTCG: _convertDisposistionToUI(dispositions.disqualifyingSTCG),
        disqualifyingLTCG: _convertDisposistionToUI(dispositions.disqualifyingLTCG),
        qualifying: _convertDisposistionToUI(dispositions.qualifying),
    };
}

function _convertDisposistionToUI(disposition: ESPPDisposition): ESPPDispositionUI {
    return {
        name: disposition.name,
        taxes: _convertTaxestoUI(disposition.taxes),
        outcome: disposition.outcome,
    };
}

function _convertTaxestoUI(taxes: ESPPTaxes): ESPPTaxesUI {
    return {
        ordinaryIncome: formatUSD(taxes.ordinaryIncome),
        stcg: formatUSD(taxes.stcg),
        ltcg: formatUSD(taxes.ltcg),
        total: formatUSD(taxes.total),
        details: _convertTaxestoDetailsUI(taxes),
        lossCarryforward: taxes.lossCarryforward ? formatUSD(taxes.lossCarryforward) : undefined,
    };
}

function _convertTaxestoDetailsUI(taxes: ESPPTaxes): ESPPDetailsUI[] {
    const lines = [
        { label: 'Federal Ordinary Income', tax: taxes.ordinaryIncome },
        { label: 'Federal STCG', tax: taxes.stcg },
        { label: 'Federal LTCG', tax: taxes.ltcg },
        { label: 'State', tax: taxes.state },
        { label: 'Local', tax: taxes.local },
    ];

    return lines
        .filter(({ tax }) => tax)
        .map(({ label, tax }) => ({ label, amount: formatUSD(tax) }));
}
