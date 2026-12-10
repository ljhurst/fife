import { addDays, firstDayOfNextYearFromDate, weeksBetweenDates } from '#/dates.ts';

const WEEKS_PER_YEAR = 52;

interface PaychecksRemainingInput {
    paychecksPerYear: number;
    nextPaycheckDate: Date;
}

function calculatePaychecksRemaining(input: PaychecksRemainingInput): number {
    const firstDayOfNextYearFromPaycheckDate = firstDayOfNextYearFromDate(input.nextPaycheckDate);
    const firstDayOfNextYearFromPaycheckPlusOneDate = addDays(
        firstDayOfNextYearFromPaycheckDate,
        1,
    );

    const weeksBetweenPaycheckDateAndFirstOfNextYear = Math.ceil(
        weeksBetweenDates(input.nextPaycheckDate, firstDayOfNextYearFromPaycheckPlusOneDate),
    );

    const paychecksPerWeek = input.paychecksPerYear / WEEKS_PER_YEAR;

    return Math.floor(weeksBetweenPaycheckDateAndFirstOfNextYear * paychecksPerWeek);
}

export { calculatePaychecksRemaining };
export type { PaychecksRemainingInput };
