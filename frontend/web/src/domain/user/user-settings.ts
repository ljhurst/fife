import type { PaySchedule } from '@fife/core';

interface FinanceSettings {
    annualSalary: number;
    paySchedule: PaySchedule;
}

interface Settings {
    finance: FinanceSettings;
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
