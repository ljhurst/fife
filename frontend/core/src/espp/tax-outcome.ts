const ESPPTaxOutcome = {
    GOOD: 'GOOD',
    BETTER: 'BETTER',
    BEST: 'BEST',
} as const;

type ESPPTaxOutcome = (typeof ESPPTaxOutcome)[keyof typeof ESPPTaxOutcome];

export { ESPPTaxOutcome };
