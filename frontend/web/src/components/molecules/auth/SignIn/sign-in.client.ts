import Alpine from 'alpinejs';

import type { XData } from '@/domain/components/x-data';
import { signInRedirect } from '@/utils/auth';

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
