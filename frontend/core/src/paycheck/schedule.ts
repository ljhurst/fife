const PaySchedule = {
    WEEKLY: 'weekly',
    BIWEEKLY: 'biweekly',
    SEMIMONTHLY_15_LAST: 'semimonthly-15-last',
    SEMIMONTHLY_1_15: 'semimonthly-1-15',
    MONTHLY: 'monthly',
} as const;

type PaySchedule = (typeof PaySchedule)[keyof typeof PaySchedule];

const PAYCHECKS_PER_YEAR: Readonly<Record<PaySchedule, number>> = {
    [PaySchedule.WEEKLY]: 52,
    [PaySchedule.BIWEEKLY]: 26,
    [PaySchedule.SEMIMONTHLY_15_LAST]: 24,
    [PaySchedule.SEMIMONTHLY_1_15]: 24,
    [PaySchedule.MONTHLY]: 12,
};

function isPaySchedule(value: string): value is PaySchedule {
    return (Object.values(PaySchedule) as string[]).includes(value);
}

export { PAYCHECKS_PER_YEAR, PaySchedule, isPaySchedule };
