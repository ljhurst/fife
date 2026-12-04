import Alpine from 'alpinejs';

import type { CurrentUser } from '@/domain/auth/current-user';
import type { XData } from '@/domain/components/x-data';
import { getCurrentUser, signOutRedirect } from '@/utils/auth';
import { clearCache } from '@/utils/cache';

type NavigationXData = XData<
    { currentUser: CurrentUser | null; isActive: boolean; isAccountMenuOpen: boolean },
    {
        init(): Promise<void>;
        toggleIsActive(): void;
        toggleAccountMenu(): void;
        closeAccountMenu(): void;
        signOut(): Promise<void>;
    }
>;

function navigationXData(): NavigationXData {
    return {
        data: {
            currentUser: null,
            isActive: false,
            isAccountMenuOpen: false,
        },
        methods: {
            async init(this: NavigationXData): Promise<void> {
                this.data.currentUser = await getCurrentUser();
            },
            toggleIsActive(this: NavigationXData): void {
                this.data.isActive = !this.data.isActive;
            },
            toggleAccountMenu(this: NavigationXData): void {
                this.data.isAccountMenuOpen = !this.data.isAccountMenuOpen;
            },
            closeAccountMenu(this: NavigationXData): void {
                this.data.isAccountMenuOpen = false;
            },
            async signOut(this: NavigationXData): Promise<void> {
                clearCache();

                await signOutRedirect();
            },
        },
    };
}

Alpine.data('navigationXData', navigationXData);
