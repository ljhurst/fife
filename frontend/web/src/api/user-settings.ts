import type { PaySchedule, TaxRates } from '@fife/core';

interface FinanceSettings {
    annualSalary: number;
    paySchedule: PaySchedule;
}

// A section is missing until it has been saved, and saving one keeps the others.
interface Settings {
    finance?: FinanceSettings;
    tax?: TaxRates;
}

interface ChangeableSettings {
    settings: Settings;
}

interface BaseUserSettings extends ChangeableSettings {
    userId: string;
}

interface UserSettings extends BaseUserSettings {
    createdAt: Date;
    updatedAt: Date;
}

interface RawUserSettings extends BaseUserSettings {
    createdAt: string;
    updatedAt: string;
}

export type { BaseUserSettings, Settings, UserSettings, RawUserSettings };
