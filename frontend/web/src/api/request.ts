import { authHeader } from '@/auth';
import { API_URL } from '@/constants';

type Method = 'GET' | 'POST' | 'PUT' | 'DELETE';

class RequestError extends Error {
    constructor(
        readonly status: number,
        message: string,
    ) {
        super(message);
        this.name = 'RequestError';
    }
}

/** Calls the API as the signed-in user, and throws unless it succeeds. */
async function request(method: Method, path: string, body?: object): Promise<Response> {
    const response = await fetch(`${API_URL}${path}`, {
        method,
        headers: {
            ...(await authHeader()),
            ...(body ? { 'Content-Type': 'application/json' } : {}),
        },
        ...(body ? { body: JSON.stringify(body) } : {}),
    });

    if (!response.ok) {
        const message = `${method} ${path} failed: ${response.statusText}`;

        throw new RequestError(response.status, message);
    }

    return response;
}

export { request, RequestError };
