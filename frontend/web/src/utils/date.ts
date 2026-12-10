const EPOCH_DATE = new Date(0);

const WEEKS_PER_YEAR = 52;
const MILLISECONDS_PER_WEEK = 1000 * 60 * 60 * 24 * 7;

function addDays(date: Date, days: number): Date {
    const newDate = new Date(date);
    newDate.setDate(newDate.getDate() + days);

    return newDate;
}

function formatDateYYYYMMDD(date: Date): string {
    return date.toISOString().slice(0, 10);
}

function firstDayOfNextYearFromDate(date: Date): Date {
    const nextYear = date.getUTCFullYear() + 1;

    return new Date(Date.UTC(nextYear, 0, 1));
}

function weeksBewteenDates(date1: Date, date2: Date): number {
    const diff = Math.abs(date1.getTime() - date2.getTime());

    return diff / MILLISECONDS_PER_WEEK;
}

export {
    EPOCH_DATE,
    WEEKS_PER_YEAR,
    addDays,
    formatDateYYYYMMDD,
    firstDayOfNextYearFromDate,
    weeksBewteenDates,
};
