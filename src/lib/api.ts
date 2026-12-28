import type { DecisionWrite } from './decisionWriter';

export class ApiError extends Error {
	constructor(
		readonly status: number,
		message: string
	) {
		super(message);
	}
}

// Request to one of the app's own endpoints, with JSON or a file as the body. Throws an ApiError unless it worked. The
// message is the server's own, meant for people, if there is one.
export async function api<T = unknown>(
	path: string,
	method: 'POST' | 'PUT' | 'PATCH' | 'DELETE',
	body?: unknown,
	options: { keepalive?: boolean } = {}
): Promise<T> {
	const isFile = body instanceof Blob;
	const response = await fetch(path, {
		method,
		headers: {
			Accept: 'application/json',
			'Content-Type': isFile ? body.type : 'application/json'
		},
		body: body === undefined || isFile ? body : JSON.stringify(body),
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
