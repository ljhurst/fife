import { ROUTES } from '@/constants';

enum ToolCategory {
    WORK = 'Work',
}

interface Tool {
    name: string;
    summary: string;
    route: string;
    icon: string;
    category: ToolCategory;
}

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

export { TOOLS, ToolCategory };
export type { Tool };
