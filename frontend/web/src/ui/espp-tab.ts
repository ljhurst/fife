const ESPPTab = {
    LOTS: 'lots',
    SALES: 'sales',
    PLANS: 'plans',
} as const;

type ESPPTab = (typeof ESPPTab)[keyof typeof ESPPTab];

const ESPP_TAB_OPTIONS = Object.freeze([
    { value: ESPPTab.LOTS, label: 'Lots' },
    { value: ESPPTab.SALES, label: 'Sales' },
    { value: ESPPTab.PLANS, label: 'Plans' },
]);

export { ESPPTab, ESPP_TAB_OPTIONS };
