import Alpine from 'alpinejs';

import { signInRedirect } from '@/auth';
import type { XData } from '@/ui/x-data';

type SignInXData = XData<
    {},
    {
        signIn(this: SignInXData): Promise<void>;
    }
>;

function signInXData(): SignInXData {
    return {
        data: {},
        methods: {
            async signIn(this: SignInXData): Promise<void> {
                await signInRedirect();
            },
        },
    };
}

Alpine.data('signInXData', signInXData);
