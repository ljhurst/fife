import { INFINITE_DATE, addYears, latestDate } from '#/dates.ts';
import { ESPPDispositionName } from '#/espp/disposition-name.ts';
import { type ESPPLot, type ESPPSale } from '#/espp/lot.ts';
import { type ESPPPlanTerms } from '#/espp/plan.ts';
import { ESPPTaxOutcome } from '#/espp/tax-outcome.ts';
import { type TaxRates } from '#/tax-rates.ts';

const CAPITAL_LOSS_INCOME_OFFSET_LIMIT = 3000;

interface ESPPGains {
    discountAmount: number;
    market: number;
    total: number;
}

/** `ordinaryIncome`, `stcg` and `ltcg` are federal tax. */
interface ESPPTaxes {
    ordinaryIncome: number;
    stcg: number;
    ltcg: number;
    state: number;
    local: number;
    total: number;
    lossCarryforward: number;
}

/** What gets taxed, split by the federal treatment it gets. */
interface TaxableAmounts {
    ordinaryIncome: number;
    stcg: number;
    ltcg: number;
}

interface CapitalGain {
    taxable: number;
    isLoss: boolean;
    lossCarryforward: number;
}

interface ESPPDisposition {
    name: ESPPDispositionName;
    taxes: ESPPTaxes;
    outcome: ESPPTaxOutcome;
    endDate: Date;
}

type UnrankedDisposition = Omit<ESPPDisposition, 'outcome'>;

interface ESPPDispositions {
    disqualifyingSTCG: ESPPDisposition;
    disqualifyingLTCG: ESPPDisposition;
    qualifying: ESPPDisposition;
}

interface ESPPScenario {
    marketPrice: number;
    gains: ESPPGains;
    dispositions: ESPPDispositions;
}

interface ESPPSaleOutcome {
    sale: ESPPSale;
    gains: ESPPGains;
    disposition: ESPPDisposition;
}

function calculateDiscountAmount(lot: ESPPLot): number {
    return (lot.offerEndPrice - lot.purchasePrice) * lot.shares;
}

function calculateScenario(
    lot: ESPPLot,
    terms: ESPPPlanTerms,
    marketPrice: number,
    rates: TaxRates,
): ESPPScenario {
    const discountAmount = calculateDiscountAmount(lot);
    const market = _calculateMarketGain(lot.offerEndPrice, marketPrice, lot.shares);
    const gains = { discountAmount, market, total: discountAmount + market };
    const dispositions = _createDispositions(lot, terms, gains, marketPrice, lot.shares, rates);

    return { marketPrice, gains, dispositions };
}

function calculateSaleOutcome(
    lot: ESPPLot,
    terms: ESPPPlanTerms,
    sale: ESPPSale,
    rates: TaxRates,
): ESPPSaleOutcome {
    const discountAmount = calculateDiscountAmount(lot) * (sale.shares / lot.shares);
    const market = _calculateMarketGain(lot.offerEndPrice, sale.price, sale.shares);
    const gains = { discountAmount, market, total: discountAmount + market };
    const dispositions = _createDispositions(lot, terms, gains, sale.price, sale.shares, rates);

    return { sale, gains, disposition: _selectSaleDisposition(lot, sale, dispositions) };
}

export {
    CAPITAL_LOSS_INCOME_OFFSET_LIMIT,
    calculateDiscountAmount,
    calculateSaleOutcome,
    calculateScenario,
};
export type {
    ESPPDisposition,
    ESPPDispositions,
    ESPPGains,
    ESPPSaleOutcome,
    ESPPScenario,
    ESPPTaxes,
};

function _calculateMarketGain(offerEndPrice: number, marketPrice: number, shares: number): number {
    return (marketPrice - offerEndPrice) * shares;
}

function _createDispositions(
    lot: ESPPLot,
    terms: ESPPPlanTerms,
    gains: ESPPGains,
    marketPrice: number,
    shares: number,
    rates: TaxRates,
): ESPPDispositions {
    return _rankByTotalTax(
        _createDisqualifyingDispositionSTCG(lot, gains, rates),
        _createDisqualifyingDispositionLTCG(lot, gains, rates),
        _createQualifyingDisposition(lot, terms, marketPrice, shares, rates),
    );
}

function _rankByTotalTax(
    disqualifyingSTCG: UnrankedDisposition,
    disqualifyingLTCG: UnrankedDisposition,
    qualifying: UnrankedDisposition,
): ESPPDispositions {
    const cents = (disposition: UnrankedDisposition): number =>
        Math.round(disposition.taxes.total * 100);
    const totals = [disqualifyingSTCG, disqualifyingLTCG, qualifying].map(cents);
    const ranked = [...new Set(totals)].sort((a, b) => a - b);
    const outcomes = [ESPPTaxOutcome.BEST, ESPPTaxOutcome.BETTER, ESPPTaxOutcome.GOOD];
    const rank = (disposition: UnrankedDisposition): ESPPDisposition => ({
        ...disposition,
        outcome: outcomes[ranked.indexOf(cents(disposition))]!,
    });

    return {
        disqualifyingSTCG: rank(disqualifyingSTCG),
        disqualifyingLTCG: rank(disqualifyingLTCG),
        qualifying: rank(qualifying),
    };
}

function _createDisqualifyingDispositionSTCG(
    lot: ESPPLot,
    gains: ESPPGains,
    rates: TaxRates,
): UnrankedDisposition {
    const taxes = _calculateDisqualifyingDispositionSTCGTaxes(gains, rates);
    const endDate = _calculateLongTermGainsDate(lot.purchaseDate);

    return {
        name: ESPPDispositionName.DISQUALIFYING_STCG,
        taxes: taxes,
        endDate: endDate,
    };
}

function _calculateDisqualifyingDispositionSTCGTaxes(gains: ESPPGains, rates: TaxRates): ESPPTaxes {
    const capital = _calculateCapitalGain(gains.market);

    return _calculateTaxes(
        { ordinaryIncome: gains.discountAmount, stcg: capital.taxable, ltcg: 0 },
        capital,
        rates,
    );
}

function _createDisqualifyingDispositionLTCG(
    lot: ESPPLot,
    gains: ESPPGains,
    rates: TaxRates,
): UnrankedDisposition {
    const taxes = _calculateDisqualifyingDispositionLTCGTaxes(gains, rates);
    const endDate = _calculateQualifyingDispositionDate(lot.grantDate, lot.purchaseDate);

    return {
        name: ESPPDispositionName.DISQUALIFYING_LTCG,
        taxes: taxes,
        endDate: endDate,
    };
}

function _calculateDisqualifyingDispositionLTCGTaxes(gains: ESPPGains, rates: TaxRates): ESPPTaxes {
    const capital = _calculateCapitalGain(gains.market);

    return _calculateTaxes(
        { ordinaryIncome: gains.discountAmount, stcg: 0, ltcg: capital.taxable },
        capital,
        rates,
    );
}

function _createQualifyingDisposition(
    lot: ESPPLot,
    terms: ESPPPlanTerms,
    marketPrice: number,
    shares: number,
    rates: TaxRates,
): UnrankedDisposition {
    const taxes = _calculateQualifyingDispositionTaxes(
        lot.offerStartPrice * terms.discountRate,
        lot.purchasePrice,
        marketPrice,
        shares,
        rates,
    );
    const endDate = INFINITE_DATE;

    return {
        name: ESPPDispositionName.QUALIFYING,
        taxes: taxes,
        endDate: endDate,
    };
}

function _calculateQualifyingDispositionTaxes(
    discountPerShare: number,
    purchasePrice: number,
    marketPrice: number,
    shares: number,
    rates: TaxRates,
): ESPPTaxes {
    const qualifyingGain = (marketPrice - purchasePrice) * shares;
    const qualifyingDiscount = discountPerShare * shares;

    const ordinaryIncome = Math.max(0, Math.min(qualifyingDiscount, qualifyingGain));

    const capital = _calculateCapitalGain(qualifyingGain - ordinaryIncome);

    return _calculateTaxes({ ordinaryIncome, stcg: 0, ltcg: capital.taxable }, capital, rates);
}

// With no other capital gains to cancel, a loss reduces ordinary income up to a limit.
function _calculateCapitalGain(gain: number): CapitalGain {
    if (gain >= 0) {
        return { taxable: gain, isLoss: false, lossCarryforward: 0 };
    }

    const offset = Math.min(-gain, CAPITAL_LOSS_INCOME_OFFSET_LIMIT);

    return { taxable: -offset, isLoss: true, lossCarryforward: -gain - offset };
}

function _calculateTaxes(
    amounts: TaxableAmounts,
    capital: CapitalGain,
    rates: TaxRates,
): ESPPTaxes {
    // A loss comes off ordinary income, so it saves tax at that rate however long it was held.
    const longTermRate = capital.isLoss ? rates.federalOrdinary : rates.federalLongTerm;
    const taxable = amounts.ordinaryIncome + amounts.stcg + amounts.ltcg;

    const ordinaryIncome = amounts.ordinaryIncome * rates.federalOrdinary;
    const stcg = amounts.stcg * rates.federalOrdinary;
    const ltcg = amounts.ltcg * longTermRate;
    const state = taxable * rates.state;
    const local = taxable * rates.local;

    return {
        ordinaryIncome,
        stcg,
        ltcg,
        state,
        local,
        total: ordinaryIncome + stcg + ltcg + state + local,
        lossCarryforward: capital.lossCarryforward,
    };
}

function _calculateLongTermGainsDate(purchaseDate: Date): Date {
    return addYears(purchaseDate, 1);
}

function _calculateQualifyingDispositionDate(grantDate: Date, purchaseDate: Date): Date {
    const twoYearsAfterGrantDate = addYears(grantDate, 2);
    const oneYearAfterPurchaseDate = addYears(purchaseDate, 1);

    return latestDate(twoYearsAfterGrantDate, oneYearAfterPurchaseDate);
}

function _selectSaleDisposition(
    lot: ESPPLot,
    sale: ESPPSale,
    dispositions: ESPPDispositions,
): ESPPDisposition {
    if (sale.date <= _calculateLongTermGainsDate(lot.purchaseDate)) {
        return dispositions.disqualifyingSTCG;
    }

    if (sale.date <= _calculateQualifyingDispositionDate(lot.grantDate, lot.purchaseDate)) {
        return dispositions.disqualifyingLTCG;
    }

    return dispositions.qualifying;
}
