import { PaySchedule } from '@fife/core';

import type { Tool } from '@/ui/tool';
import { ToolCategory } from '@/ui/tool';

const API_URL = 'https://fi37z0j9pg.execute-api.us-east-1.amazonaws.com/prod';

const SITE_NAME = 'FiFE';
const SITE_EMOJI = '🪈';
const SITE_TITLE = `${SITE_NAME} ${SITE_EMOJI}`;
const SITE_DESCRIPTION = 'Finance for Everyone';

const ROUTES = Object.freeze({
    HOME: '/',
    WORK_401K: 'work/401k/',
    WORK_ESPP: 'work/espp/',
    WORK_PAYCHECK: 'work/paycheck/',
    MY_SETTINGS: 'my/settings/',
    AUTH_AFTER_LOGIN: 'auth/after-login/',
});

const TOOLS: readonly Tool[] = Object.freeze([
    {
        name: 'Paycheck',
        summary: 'See how many paychecks you have left this year.',
        route: ROUTES.WORK_PAYCHECK,
        icon: 'fa-money-check-dollar',
        category: ToolCategory.WORK,
    },
    {
        name: '401k',
        summary: 'Make sure you max out your contributions.',
        route: ROUTES.WORK_401K,
        icon: 'fa-piggy-bank',
        category: ToolCategory.WORK,
    },
    {
        name: 'ESPP',
        summary: 'Understand the taxes on your ESPP sales.',
        route: ROUTES.WORK_ESPP,
        icon: 'fa-chart-line',
        category: ToolCategory.WORK,
    },
]);

const PAY_SCHEDULE_OPTIONS = Object.freeze([
    { value: PaySchedule.WEEKLY, label: 'Weekly' },
    { value: PaySchedule.BIWEEKLY, label: 'Every two weeks' },
    { value: PaySchedule.SEMIMONTHLY_1_15, label: '1st and 15th' },
    { value: PaySchedule.SEMIMONTHLY_15_LAST, label: '15th and last day' },
    { value: PaySchedule.MONTHLY, label: 'Monthly' },
]);

export {
    API_URL,
    PAY_SCHEDULE_OPTIONS,
    SITE_NAME,
    SITE_EMOJI,
    SITE_TITLE,
    SITE_DESCRIPTION,
    ROUTES,
    TOOLS,
};
