import { PaySchedule } from '@fife/core';

const PAY_SCHEDULE_OPTIONS = Object.freeze([
    { value: PaySchedule.WEEKLY, label: 'Weekly' },
    { value: PaySchedule.BIWEEKLY, label: 'Every two weeks' },
    { value: PaySchedule.SEMIMONTHLY_1_15, label: '1st and 15th' },
    { value: PaySchedule.SEMIMONTHLY_15_LAST, label: '15th and last day' },
    { value: PaySchedule.MONTHLY, label: 'Monthly' },
]);

export { PAY_SCHEDULE_OPTIONS };
