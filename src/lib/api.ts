import type { DecisionWrite } from './decisionWriter';

export class ApiError extends Error {
	constructor(
		readonly status: number,
		message: string
	) {
		super(message);
	}
}

// JSON request to one of the app's own endpoints. Throws an ApiError unless it worked. The
// message is the server's own, meant for people, if there is one.
export async function api<T = unknown>(
	path: string,
	method: 'POST' | 'PATCH' | 'DELETE',
	body?: unknown,
	options: { keepalive?: boolean } = {}
): Promise<T> {
	const response = await fetch(path, {
		method,
		headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
		body: body === undefined ? undefined : JSON.stringify(body),
		keepalive: options.keepalive
	});
	const data: unknown = await response.json().catch(() => null);
	if (!response.ok) {
		const message =
			data && typeof data === 'object' && 'message' in data ? String(data.message) : '';
		throw new ApiError(response.status, message);
	}
	return data as T;
}

export async function saveDecisions(albumId: number, batch: DecisionWrite[]): Promise<void> {
	// keepalive: a decision made right before closing the tab still arrives.
	await api(`/albums/${albumId}/decisions`, 'POST', batch, { keepalive: batch.length < 500 });
}
