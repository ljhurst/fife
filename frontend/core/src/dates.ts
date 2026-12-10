const INFINITE_DATE = new Date(8640000000000000);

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

export { INFINITE_DATE, addYears, latestDate };
