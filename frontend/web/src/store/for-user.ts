import type { CurrentUser } from '@/auth';
import { accountStore } from '@/store/account';
import { browserStore } from '@/store/browser';
import type { ESPPStore } from '@/store/espp-store';

/** The account of a signed-in user, or this browser for anyone else. */
function storeFor(user: CurrentUser | null): ESPPStore {
    return user ? accountStore(user.id) : browserStore();
}

export { storeFor };
