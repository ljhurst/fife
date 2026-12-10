import { INFINITE_DATE, addYears, latestDate } from '#/dates.ts';
import { ESPPDispositionName } from '#/espp/disposition-name.ts';
import { type ESPPLot, type ESPPSale } from '#/espp/lot.ts';
import { ESPPTaxOutcome } from '#/espp/tax-outcome.ts';

const ESPP_DISCOUNT = 0.15;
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

function calculateScenario(lot: ESPPLot, marketPrice: number): ESPPScenario {
    const discountAmount = calculateDiscountAmount(lot);
    const market = _calculateMarketGain(lot.offerEndPrice, marketPrice, lot.shares);
    const gains = { discountAmount, market, total: discountAmount + market };

    return {
        marketPrice,
        gains,
        dispositions: {
            disqualifyingSTCG: _createDisqualifyingDispositionSTCG(lot, gains, marketPrice),
            disqualifyingLTCG: _createDisqualifyingDispositionLTCG(lot, gains, marketPrice),
            qualifying: _createQualifyingDisposition(lot, marketPrice, lot.shares),
        },
    };
}

function calculateSaleOutcome(lot: ESPPLot, sale: ESPPSale): ESPPSaleOutcome {
    const discountAmount = calculateDiscountAmount(lot) * (sale.shares / lot.shares);
    const market = _calculateMarketGain(lot.offerEndPrice, sale.price, sale.shares);
    const gains = { discountAmount, market, total: discountAmount + market };

    return { sale, gains, disposition: _calcSaleDisposition(lot, sale, gains) };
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

function _createDisqualifyingDispositionSTCG(
    lot: ESPPLot,
    gains: ESPPGains,
    marketPrice: number,
): ESPPDisposition {
    const taxes = _calculateDisqualifyingDispositionSTCGTaxes(gains);
    const outcome = _calculateDisqualifyingDispositionSTCGOutcome(lot, marketPrice);
    const endDate = _calculateLongTermGainsDate(lot.purchaseDate);

    return {
        name: ESPPDispositionName.DISQUALIFYING_STCG,
        taxes: taxes,
        outcome: outcome,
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

function _calculateDisqualifyingDispositionSTCGOutcome(
    lot: ESPPLot,
    marketPrice: number,
): ESPPTaxOutcome {
    if (lot.offerEndPrice > lot.offerStartPrice) {
        if (marketPrice > lot.offerEndPrice) {
            return ESPPTaxOutcome.GOOD;
        } else if (marketPrice < lot.offerStartPrice) {
            return ESPPTaxOutcome.BEST;
        }

        return ESPPTaxOutcome.BETTER;
    } else if (lot.offerEndPrice < lot.offerStartPrice) {
        if (marketPrice > lot.offerEndPrice) {
            if (marketPrice <= lot.offerStartPrice * ESPP_DISCOUNT + lot.purchasePrice) {
                return ESPPTaxOutcome.BETTER;
            }

            return ESPPTaxOutcome.GOOD;
        }
    }

    return ESPPTaxOutcome.BEST;
}

function _createDisqualifyingDispositionLTCG(
    lot: ESPPLot,
    gains: ESPPGains,
    marketPrice: number,
): ESPPDisposition {
    const taxes = _calculateDisqualifyingDispositionLTCGTaxes(gains);
    const outcome = _calculateDisqualifyingDispositionLTCGOutcome(lot, marketPrice);
    const endDate = _calculateQualifyingDispositionDate(lot.grantDate, lot.purchaseDate);

    return {
        name: ESPPDispositionName.DISQUALIFYING_LTCG,
        taxes: taxes,
        outcome: outcome,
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

function _calculateDisqualifyingDispositionLTCGOutcome(
    lot: ESPPLot,
    marketPrice: number,
): ESPPTaxOutcome {
    if (lot.offerEndPrice > lot.offerStartPrice) {
        if (marketPrice < lot.offerStartPrice) {
            return ESPPTaxOutcome.BEST;
        }

        return ESPPTaxOutcome.BETTER;
    } else if (lot.offerEndPrice < lot.offerStartPrice) {
        return ESPPTaxOutcome.BEST;
    }

    return ESPPTaxOutcome.BEST;
}

function _createQualifyingDisposition(
    lot: ESPPLot,
    marketPrice: number,
    shares: number,
): ESPPDisposition {
    const taxes = _calculateQualifyingDispositionTaxes(
        lot.offerStartPrice,
        lot.purchasePrice,
        marketPrice,
        shares,
    );
    const outcome = _calculateQualifyingDispositionOutcome(lot, marketPrice);
    const endDate = INFINITE_DATE;

    return {
        name: ESPPDispositionName.QUALIFYING,
        taxes: taxes,
        outcome: outcome,
        endDate: endDate,
    };
}

function _calculateQualifyingDispositionTaxes(
    offerStartPrice: number,
    purchasePrice: number,
    marketPrice: number,
    shares: number,
): ESPPTaxes {
    const qualifyingGain = (marketPrice - purchasePrice) * shares;
    const qualifyingDiscount = offerStartPrice * ESPP_DISCOUNT * shares;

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

function _calculateQualifyingDispositionOutcome(lot: ESPPLot, marketPrice: number): ESPPTaxOutcome {
    if (lot.offerEndPrice < lot.offerStartPrice && marketPrice > lot.offerEndPrice) {
        return ESPPTaxOutcome.BETTER;
    }

    return ESPPTaxOutcome.BEST;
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

function _calcSaleDisposition(lot: ESPPLot, sale: ESPPSale, gains: ESPPGains): ESPPDisposition {
    if (sale.date <= _calculateLongTermGainsDate(lot.purchaseDate)) {
        return _createDisqualifyingDispositionSTCG(lot, gains, sale.price);
    }

    if (sale.date <= _calculateQualifyingDispositionDate(lot.grantDate, lot.purchaseDate)) {
        return _createDisqualifyingDispositionLTCG(lot, gains, sale.price);
    }

    return _createQualifyingDisposition(lot, sale.price, sale.shares);
}
