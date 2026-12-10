const INFINITE_DATE = new Date(8640000000000000);
const MILLISECONDS_PER_WEEK = 1000 * 60 * 60 * 24 * 7;

function addYears(date: Date, years: number): Date {
    const newDate = new Date(date);
    newDate.setUTCFullYear(newDate.getUTCFullYear() + years);

    // Feb 29 rolls over into March in a non-leap year.
    if (newDate.getUTCMonth() !== date.getUTCMonth()) {
        newDate.setUTCDate(0);
    }

    return newDate;
}

function latestDate(date1: Date, date2: Date): Date {
    return date1 > date2 ? date1 : date2;
}

function addDays(date: Date, days: number): Date {
    const newDate = new Date(date);
    newDate.setDate(newDate.getDate() + days);

    return newDate;
}

function firstDayOfNextYearFromDate(date: Date): Date {
    const nextYear = date.getUTCFullYear() + 1;

    return new Date(Date.UTC(nextYear, 0, 1));
}

function weeksBetweenDates(date1: Date, date2: Date): number {
    const diff = Math.abs(date1.getTime() - date2.getTime());

    return diff / MILLISECONDS_PER_WEEK;
}

export {
    INFINITE_DATE,
    addDays,
    addYears,
    firstDayOfNextYearFromDate,
    latestDate,
    weeksBetweenDates,
};
