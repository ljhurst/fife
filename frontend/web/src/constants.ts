import type { Tool } from '@/domain/tools/tool';
import { ToolCategory } from '@/domain/tools/tool-category';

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

export { SITE_NAME, SITE_EMOJI, SITE_TITLE, SITE_DESCRIPTION, ROUTES, TOOLS };
