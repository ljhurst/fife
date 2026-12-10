import {
    calculatePaychecksRemaining,
    isPayFrequency,
    type PaychecksRemainingInput,
} from '@fife/core';

import { get } from '@/api/resources/user';
import type { XData } from '@/domain/components/x-data';
import { register } from '@/utils/alpine-components';
import { getCurrentUser } from '@/utils/auth';
import { hasAllValues } from '@/utils/form';

interface ParsedPaycheckInput {
    paychecksPerYear: number;
    nextPaycheckDate: Date;
}

type PaychecksRemainingXData = XData<
    {
        paychecksPerYear: string | null;
        nextPaycheckDate: string | null;
        paychecksRemaining: number | null;
    },
    {
        init: () => Promise<void>;
        showPaychecksRemaining: () => boolean;
        onPaychecksRemainingInput: () => void;
    }
>;

function paychecksRemainingXData(): PaychecksRemainingXData {
    return {
        data: {
            paychecksPerYear: null,
            nextPaycheckDate: null,
            paychecksRemaining: null,
        },
        methods: {
            async init(this: PaychecksRemainingXData): Promise<void> {
                const user = await getCurrentUser();

                if (!user) {
                    console.log('User not found');
                    return;
                }

                const userSettings = await get(user.id);

                this.data.paychecksPerYear =
                    userSettings.settings.finance.paychecksPerYear.toString();
            },
            showPaychecksRemaining(this: PaychecksRemainingXData): boolean {
                const input = parsePaycheckRemainingInputs(this.data);

                return isInputReady(input);
            },
            onPaychecksRemainingInput(this: PaychecksRemainingXData): void {
                const inputs = parsePaycheckRemainingInputs(this.data);
                console.log('Inputs:', inputs);

                if (!isInputReady(inputs)) {
                    this.data.paychecksRemaining = null;
                    return;
                }

                this.data.paychecksRemaining = calculatePaychecksRemaining(inputs);
            },
        },
    };
}

register('paychecksRemainingXData', paychecksRemainingXData);

function parsePaycheckRemainingInputs(
    data: Record<string, string | number | null>,
): ParsedPaycheckInput {
    return {
        paychecksPerYear: parseInt(data.paychecksPerYear as string),
        // An empty field must stay invalid; `new Date(null)` would be a real date.
        nextPaycheckDate: new Date((data.nextPaycheckDate as string | null) ?? ''),
    };
}

function isInputReady(input: ParsedPaycheckInput): input is PaychecksRemainingInput {
    return hasAllValues(input) && isPayFrequency(input.paychecksPerYear);
}
