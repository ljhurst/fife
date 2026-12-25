import { DEFAULT_TAX_RATES, isPaySchedule, type TaxRates } from '@fife/core';

import { get, update, UserNotFoundError } from '@/api/resources/user';
import type { Settings } from '@/api/user-settings';
import { getCurrentUser } from '@/auth';
import { register } from '@/ui/alpine';
import { toPercentInputs, parsePercentInputs, type TaxRateInputs } from '@/ui/tax-rates';
import type { XData } from '@/ui/x-data';

type SettingsXData = XData<
    {
        annualSalary: string | null;
        paySchedule: string;
        isSaving: boolean;
        saveError: string | null;
        taxRates: TaxRateInputs;
        isSavingTaxRates: boolean;
        taxSaveError: string | null;
    },
    {
        init: () => Promise<void>;
        isSaveDisabled: () => boolean;
        saveSettings: () => Promise<void>;
        isTaxSaveDisabled: () => boolean;
        saveTaxRates: () => Promise<void>;
    }
>;

function settingsXData(): SettingsXData {
    return {
        data: {
            annualSalary: null,
            paySchedule: '',
            isSaving: false,
            saveError: null,
            // Blank until loaded, so defaults can't be saved over rates that failed to load.
            taxRates: { federalOrdinary: '', federalLongTerm: '', state: '', local: '' },
            isSavingTaxRates: false,
            taxSaveError: null,
        },
        methods: {
            async init(this: SettingsXData): Promise<void> {
                const user = await getCurrentUser();

                if (!user) {
                    console.log('No current user found, skipping settings initialization');
                    return;
                }

                try {
                    const userSettings = await get(user.id);

                    const { finance, tax } = userSettings.settings;

                    this.data.annualSalary = finance?.annualSalary.toString() ?? null;
                    this.data.paySchedule = finance?.paySchedule ?? '';

                    this.data.taxRates = toPercentInputs(tax ?? DEFAULT_TAX_RATES);
                } catch (error) {
                    if (error instanceof UserNotFoundError) {
                        this.data.taxRates = toPercentInputs(DEFAULT_TAX_RATES);
                    }

                    console.log('Error fetching user settings:', error);
                }
            },
            isSaveDisabled(this: SettingsXData): boolean {
                return (
                    !this.data.annualSalary ||
                    !isPaySchedule(this.data.paySchedule) ||
                    this.data.isSaving
                );
            },
            async saveSettings(this: SettingsXData): Promise<void> {
                const user = await getCurrentUser();

                if (!user) {
                    console.error('No current user found, cannot save settings');
                    this.data.saveError = 'No user is currently logged in.';
                    return;
                }

                const { paySchedule } = this.data;

                if (!isPaySchedule(paySchedule)) {
                    return;
                }

                const newSettings: Settings = {
                    finance: {
                        annualSalary: parseFloat(this.data.annualSalary as string),
                        paySchedule,
                    },
                };

                try {
                    this.data.isSaving = true;

                    await update(user.id, newSettings);
                } catch (error) {
                    console.error('Error saving settings:', error);
                    this.data.saveError = 'Failed to save settings. Please try again.';
                } finally {
                    this.data.isSaving = false;
                }
            },
            isTaxSaveDisabled(this: SettingsXData): boolean {
                return !parsePercentInputs(this.data.taxRates) || this.data.isSavingTaxRates;
            },
            async saveTaxRates(this: SettingsXData): Promise<void> {
                const tax: TaxRates | undefined = parsePercentInputs(this.data.taxRates);

                if (!tax) {
                    return;
                }

                const user = await getCurrentUser();

                if (!user) {
                    this.data.taxSaveError = 'No user is currently logged in.';
                    return;
                }

                try {
                    this.data.isSavingTaxRates = true;
                    this.data.taxSaveError = null;

                    await update(user.id, { tax });
                } catch (error) {
                    console.error('Error saving tax rates:', error);
                    this.data.taxSaveError = 'Failed to save tax rates. Please try again.';
                } finally {
                    this.data.isSavingTaxRates = false;
                }
            },
        },
    };
}

register('settingsXData', settingsXData);
