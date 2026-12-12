import { INFINITE_DATE, addYears, latestDate } from '#/dates.ts';
import { ESPPDispositionName } from '#/espp/disposition-name.ts';
import { type ESPPLot, type ESPPSale } from '#/espp/lot.ts';
import { type ESPPPlanTerms } from '#/espp/plan.ts';
import { ESPPTaxOutcome } from '#/espp/tax-outcome.ts';

const ORDINARY_INCOME_TAX_RATE = 0.24;
const LONG_TERM_CAPITAL_GAINS_TAX_RATE = 0.15;
const CAPITAL_LOSS_INCOME_OFFSET_LIMIT = 3000;

interface ESPPGains {
    discountAmount: number;
    market: number;
    total: number;
}

interface ESPPTaxes {
    ordinaryIncome: number;
    stcg: number;
    ltcg: number;
    total: number;
    lossCarryforward: number;
}

interface CapitalGainTax {
    tax: number;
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

function calculateScenario(lot: ESPPLot, terms: ESPPPlanTerms, marketPrice: number): ESPPScenario {
    const discountAmount = calculateDiscountAmount(lot);
    const market = _calculateMarketGain(lot.offerEndPrice, marketPrice, lot.shares);
    const gains = { discountAmount, market, total: discountAmount + market };
    const dispositions = _createDispositions(lot, terms, gains, marketPrice, lot.shares);

    return { marketPrice, gains, dispositions };
}

function calculateSaleOutcome(lot: ESPPLot, terms: ESPPPlanTerms, sale: ESPPSale): ESPPSaleOutcome {
    const discountAmount = calculateDiscountAmount(lot) * (sale.shares / lot.shares);
    const market = _calculateMarketGain(lot.offerEndPrice, sale.price, sale.shares);
    const gains = { discountAmount, market, total: discountAmount + market };
    const dispositions = _createDispositions(lot, terms, gains, sale.price, sale.shares);

    return { sale, gains, disposition: _selectSaleDisposition(lot, sale, dispositions) };
}

export {
    CAPITAL_LOSS_INCOME_OFFSET_LIMIT,
    LONG_TERM_CAPITAL_GAINS_TAX_RATE,
    ORDINARY_INCOME_TAX_RATE,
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
): ESPPDispositions {
    return _rankByTotalTax(
        _createDisqualifyingDispositionSTCG(lot, gains),
        _createDisqualifyingDispositionLTCG(lot, gains),
        _createQualifyingDisposition(lot, terms, marketPrice, shares),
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

function _createDisqualifyingDispositionSTCG(lot: ESPPLot, gains: ESPPGains): UnrankedDisposition {
    const taxes = _calculateDisqualifyingDispositionSTCGTaxes(gains);
    const endDate = _calculateLongTermGainsDate(lot.purchaseDate);

    return {
        name: ESPPDispositionName.DISQUALIFYING_STCG,
        taxes: taxes,
        endDate: endDate,
    };
}

function _calculateDisqualifyingDispositionSTCGTaxes(gains: ESPPGains): ESPPTaxes {
    const discountTaxes = gains.discountAmount * ORDINARY_INCOME_TAX_RATE;
    const capital = _calculateCapitalGainTax(gains.market, ORDINARY_INCOME_TAX_RATE);

    return {
        ordinaryIncome: discountTaxes,
        stcg: capital.tax,
        ltcg: 0,
        total: discountTaxes + capital.tax,
        lossCarryforward: capital.lossCarryforward,
    };
}

function _createDisqualifyingDispositionLTCG(lot: ESPPLot, gains: ESPPGains): UnrankedDisposition {
    const taxes = _calculateDisqualifyingDispositionLTCGTaxes(gains);
    const endDate = _calculateQualifyingDispositionDate(lot.grantDate, lot.purchaseDate);

    return {
        name: ESPPDispositionName.DISQUALIFYING_LTCG,
        taxes: taxes,
        endDate: endDate,
    };
}

function _calculateDisqualifyingDispositionLTCGTaxes(gains: ESPPGains): ESPPTaxes {
    const discountTaxes = gains.discountAmount * ORDINARY_INCOME_TAX_RATE;
    const capital = _calculateCapitalGainTax(gains.market, LONG_TERM_CAPITAL_GAINS_TAX_RATE);

    return {
        ordinaryIncome: discountTaxes,
        stcg: 0,
        ltcg: capital.tax,
        total: discountTaxes + capital.tax,
        lossCarryforward: capital.lossCarryforward,
    };
}

function _createQualifyingDisposition(
    lot: ESPPLot,
    terms: ESPPPlanTerms,
    marketPrice: number,
    shares: number,
): UnrankedDisposition {
    const taxes = _calculateQualifyingDispositionTaxes(
        lot.offerStartPrice * terms.discountRate,
        lot.purchasePrice,
        marketPrice,
        shares,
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
): ESPPTaxes {
    const qualifyingGain = (marketPrice - purchasePrice) * shares;
    const qualifyingDiscount = discountPerShare * shares;

    const ordinaryIncome = Math.max(0, Math.min(qualifyingDiscount, qualifyingGain));

    const ordinaryIncomeTaxes = ordinaryIncome * ORDINARY_INCOME_TAX_RATE;
    const capital = _calculateCapitalGainTax(
        qualifyingGain - ordinaryIncome,
        LONG_TERM_CAPITAL_GAINS_TAX_RATE,
    );

    return {
        ordinaryIncome: ordinaryIncomeTaxes,
        stcg: 0,
        ltcg: capital.tax,
        total: ordinaryIncomeTaxes + capital.tax,
        lossCarryforward: capital.lossCarryforward,
    };
}

// With no other capital gains to cancel, a loss reduces ordinary income up to a limit.
function _calculateCapitalGainTax(gain: number, gainRate: number): CapitalGainTax {
    if (gain >= 0) {
        return { tax: gain * gainRate, lossCarryforward: 0 };
    }

    const offset = Math.min(-gain, CAPITAL_LOSS_INCOME_OFFSET_LIMIT);

    return { tax: -offset * ORDINARY_INCOME_TAX_RATE, lossCarryforward: -gain - offset };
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
