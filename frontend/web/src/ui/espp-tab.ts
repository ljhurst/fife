const ESPPTab = {
    LOTS: 'lots',
    SALES: 'sales',
} as const;

type ESPPTab = (typeof ESPPTab)[keyof typeof ESPPTab];

const ESPP_TAB_OPTIONS = Object.freeze([
    { value: ESPPTab.LOTS, label: 'Lots' },
    { value: ESPPTab.SALES, label: 'Sales' },
]);

export { ESPPTab, ESPP_TAB_OPTIONS };
