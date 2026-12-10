const ESPPDispositionName = {
    DISQUALIFYING_STCG: 'Disqualifying Disposition w/ STCG',
    DISQUALIFYING_LTCG: 'Disqualifying Disposition w/ LTCG',
    QUALIFYING: 'Qualifying Disposition',
} as const;

type ESPPDispositionName = (typeof ESPPDispositionName)[keyof typeof ESPPDispositionName];

export { ESPPDispositionName };
