import {
    calculateMaximize401k,
    isPaySchedule,
    type Maximize401kBreakdown,
    type Maximize401kInput,
} from '@fife/core';

import { get } from '@/api/resources/user';
import type { XData } from '@/domain/components/x-data';
import { register } from '@/utils/alpine-components';
import { getCurrentUser } from '@/utils/auth';
import { hasAllValues } from '@/utils/form';
import { formatUSD } from '@/utils/number';

interface BreakdownItem {
    label: string;
    value: string;
}

type Parsed401kInput = Omit<Maximize401kInput, 'paySchedule'> & { paySchedule: string };

type Maximize401kXData = XData<
    {
        annualSalary: string | null;
        annualContributionLimit: string | null;
        contributionsSoFar: string | null;
        paySchedule: string;
        paychecksRemaining: string | null;
        ceilContributionPercent: number | null;
        isDetailsOpen: boolean;
        breakdownDetails: Maximize401kBreakdown | null;
        breakdownItems: BreakdownItem[];
        breakdownTotal: string;
    },
    {
        init: () => Promise<void>;
        showMaximize401k: () => boolean;
        on401kDetailsInput: () => void;
        toggleDetails: () => void;
    }
>;

function maximize401kXData(): Maximize401kXData {
    return {
        data: {
            annualSalary: null,
            annualContributionLimit: null,
            contributionsSoFar: null,
            paySchedule: '',
            paychecksRemaining: null,
            ceilContributionPercent: null,
            isDetailsOpen: false,
            breakdownDetails: null,
            breakdownItems: [],
            breakdownTotal: '',
        },
        methods: {
            async init(this: Maximize401kXData): Promise<void> {
                const user = await getCurrentUser();

                if (!user) {
                    console.log('User not found');
                    return;
                }

                const userSettings = await get(user.id);

                this.data.annualSalary = userSettings.settings.finance.annualSalary.toString();
                this.data.paySchedule = userSettings.settings.finance.paySchedule ?? '';
            },
            showMaximize401k(this: Maximize401kXData): boolean {
                const input = parseInputs(this.data);

                return isInputReady(input);
            },
            on401kDetailsInput(this: Maximize401kXData): void {
                console.log('Annual Salary:', this.data.annualSalary);
                console.log('Annual Contribution Limit:', this.data.annualContributionLimit);
                console.log('Contributions So Far:', this.data.contributionsSoFar);
                console.log('Paychecks Remaining:', this.data.paychecksRemaining);

                const input = parseInputs(this.data);

                if (!isInputReady(input)) {
                    this.data.ceilContributionPercent = null;
                    this.data.breakdownDetails = null;
                    this.data.breakdownItems = [];
                    this.data.breakdownTotal = '';
                    return;
                }

                const breakdown = calculateMaximize401k(input);
                this.data.ceilContributionPercent = breakdown.ceiledPercentage;
                this.data.breakdownDetails = breakdown;
                this.data.breakdownItems = [
                    {
                        label: 'Remaining Contribution',
                        value: formatUSD(breakdown.remainingContribution),
                    },
                    {
                        label: 'Salary Per Paycheck',
                        value: formatUSD(breakdown.salaryPerPaycheck),
                    },
                    {
                        label: 'Contribution Per Paycheck',
                        value: formatUSD(breakdown.contributionPerPaycheck),
                    },
                    {
                        label: 'Raw Percentage',
                        value: breakdown.rawPercentage.toFixed(2) + '%',
                    },
                ];
                this.data.breakdownTotal = formatUSD(breakdown.totalWithCeiledPercent);
            },
            toggleDetails(this: Maximize401kXData): void {
                this.data.isDetailsOpen = !this.data.isDetailsOpen;
            },
        },
    };
}

register('maximize401kXData', maximize401kXData);

function parseInputs(
    inputs: Pick<
        Maximize401kXData['data'],
        | 'annualSalary'
        | 'annualContributionLimit'
        | 'contributionsSoFar'
        | 'paySchedule'
        | 'paychecksRemaining'
    >,
): Parsed401kInput {
    return {
        annualSalary: parseFloat(inputs.annualSalary as string),
        annualContributionLimit: parseInt(inputs.annualContributionLimit as string),
        contributionsSoFar: parseFloat(inputs.contributionsSoFar as string),
        paySchedule: inputs.paySchedule,
        paychecksRemaining: parseInt(inputs.paychecksRemaining as string),
    };
}

function isInputReady(input: Parsed401kInput): input is Maximize401kInput {
    return hasAllValues(input) && isPaySchedule(input.paySchedule);
}
