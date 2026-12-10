import { isPaySchedule } from '@fife/core';

import { get, update } from '@/api/resources/user';
import type { XData } from '@/domain/components/x-data';
import type { Settings } from '@/domain/user/user-settings';
import { register } from '@/utils/alpine-components';
import { getCurrentUser } from '@/utils/auth';

type SettingsXData = XData<
    {
        annualSalary: string | null;
        paySchedule: string;
        isSaving: boolean;
        saveError: string | null;
    },
    {
        init: () => Promise<void>;
        isSaveDisabled: () => boolean;
        saveSettings: () => Promise<void>;
    }
>;

function settingsXData(): SettingsXData {
    return {
        data: {
            annualSalary: null,
            paySchedule: '',
            isSaving: false,
            saveError: null,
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

                    this.data.annualSalary = userSettings.settings.finance.annualSalary.toString();
                    this.data.paySchedule = userSettings.settings.finance.paySchedule ?? '';
                } catch (error) {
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
        },
    };
}

register('settingsXData', settingsXData);
