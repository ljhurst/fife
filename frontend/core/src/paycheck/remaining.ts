const PAY_FREQUENCIES = [52, 26, 24, 12] as const;
const MILLISECONDS_PER_DAY = 1000 * 60 * 60 * 24;

type PayFrequency = (typeof PAY_FREQUENCIES)[number];

interface PaychecksRemainingInput {
    paychecksPerYear: PayFrequency;
    nextPaycheckDate: Date;
}

const COUNTERS: Record<PayFrequency, (nextPaycheckDate: Date) => number> = {
    52: (date) => _countEveryNDays(date, 7),
    26: (date) => _countEveryNDays(date, 14),
    24: _countTwiceMonthly,
    12: _countMonthsLeft,
};

/**
 * Counts the pay dates left in the year, including the next one. Twice-monthly pay is
 * assumed to fall on the 15th and the last day of the month.
 */
function calculatePaychecksRemaining(input: PaychecksRemainingInput): number {
    return COUNTERS[input.paychecksPerYear](input.nextPaycheckDate);
}

function isPayFrequency(value: number): value is PayFrequency {
    return (PAY_FREQUENCIES as readonly number[]).includes(value);
}

export { calculatePaychecksRemaining, isPayFrequency };
export type { PayFrequency, PaychecksRemainingInput };

function _countEveryNDays(nextPaycheckDate: Date, days: number): number {
    const lastDayOfYear = Date.UTC(nextPaycheckDate.getUTCFullYear(), 11, 31);
    const daysLeft = (lastDayOfYear - nextPaycheckDate.getTime()) / MILLISECONDS_PER_DAY;

    return Math.floor(daysLeft / days) + 1;
}

function _countTwiceMonthly(nextPaycheckDate: Date): number {
    const leftThisMonth = nextPaycheckDate.getUTCDate() <= 15 ? 2 : 1;

    return (_countMonthsLeft(nextPaycheckDate) - 1) * 2 + leftThisMonth;
}

function _countMonthsLeft(nextPaycheckDate: Date): number {
    return 12 - nextPaycheckDate.getUTCMonth();
}
