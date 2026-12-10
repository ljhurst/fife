import { PaySchedule } from '#/paycheck/schedule.ts';

const MILLISECONDS_PER_DAY = 1000 * 60 * 60 * 24;

interface PaychecksRemainingInput {
    paySchedule: PaySchedule;
    nextPaycheckDate: Date;
}

const COUNTERS: Record<PaySchedule, (nextPaycheckDate: Date) => number> = {
    [PaySchedule.WEEKLY]: (date) => _countEveryNDays(date, 7),
    [PaySchedule.BIWEEKLY]: (date) => _countEveryNDays(date, 14),
    [PaySchedule.SEMIMONTHLY_15_LAST]: _count15thAndLast,
    [PaySchedule.SEMIMONTHLY_1_15]: _count1stAnd15th,
    [PaySchedule.MONTHLY]: _countMonthsLeft,
};

/** Counts the pay dates left in the year, including the next one. */
function calculatePaychecksRemaining(input: PaychecksRemainingInput): number {
    return COUNTERS[input.paySchedule](input.nextPaycheckDate);
}

export { calculatePaychecksRemaining };
export type { PaychecksRemainingInput };

function _countEveryNDays(nextPaycheckDate: Date, days: number): number {
    const lastDayOfYear = Date.UTC(nextPaycheckDate.getUTCFullYear(), 11, 31);
    const daysLeft = (lastDayOfYear - nextPaycheckDate.getTime()) / MILLISECONDS_PER_DAY;

    return Math.floor(daysLeft / days) + 1;
}

function _count15thAndLast(nextPaycheckDate: Date): number {
    const leftThisMonth = nextPaycheckDate.getUTCDate() <= 15 ? 2 : 1;

    return _countTwiceMonthly(nextPaycheckDate, leftThisMonth);
}

function _count1stAnd15th(nextPaycheckDate: Date): number {
    const day = nextPaycheckDate.getUTCDate();
    // After the 15th, the next paycheck is the following month's 1st, paid early.
    const leftThisMonth = day === 1 ? 2 : day <= 15 ? 1 : 0;

    return _countTwiceMonthly(nextPaycheckDate, leftThisMonth);
}

function _countTwiceMonthly(nextPaycheckDate: Date, leftThisMonth: number): number {
    const laterMonths = _countMonthsLeft(nextPaycheckDate) - 1;

    return Math.max(1, laterMonths * 2 + leftThisMonth);
}

function _countMonthsLeft(nextPaycheckDate: Date): number {
    return 12 - nextPaycheckDate.getUTCMonth();
}
