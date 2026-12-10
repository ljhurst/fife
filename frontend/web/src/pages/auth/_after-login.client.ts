import type { XData } from '@/domain/components/x-data';
import { register } from '@/utils/alpine-components';
import { completeSignIn, signInRedirect } from '@/utils/auth';

enum AfterLoginStatus {
    SIGNING_IN = 'SIGNING_IN',
    FAILED = 'FAILED',
}

type AfterLoginXData = XData<
    {
        status: AfterLoginStatus;
    },
    {
        init: () => Promise<void>;
        isSigningIn: () => boolean;
        hasFailed: () => boolean;
        signIn: () => Promise<void>;
    }
>;

function afterLoginXData(): AfterLoginXData {
    return {
        data: {
            status: AfterLoginStatus.SIGNING_IN,
        },
        methods: {
            async init(this: AfterLoginXData): Promise<void> {
                try {
                    const returnTo = await completeSignIn();

                    window.location.replace(returnTo);
                } catch (error) {
                    console.error('Sign in failed:', error);
                    this.data.status = AfterLoginStatus.FAILED;
                }
            },
            isSigningIn(this: AfterLoginXData): boolean {
                return this.data.status === AfterLoginStatus.SIGNING_IN;
            },
            hasFailed(this: AfterLoginXData): boolean {
                return this.data.status === AfterLoginStatus.FAILED;
            },
            async signIn(this: AfterLoginXData): Promise<void> {
                await signInRedirect();
            },
        },
    };
}

register('afterLoginXData', afterLoginXData);
