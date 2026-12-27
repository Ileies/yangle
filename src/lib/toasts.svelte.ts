// Short messages at the bottom of the screen, shown by Toaster.svelte in the root layout.
export type Toast = {
	id: number;
	message: string;
	tone: 'info' | 'error';
	action?: { label: string; run: () => void };
};

const VISIBLE_MS = 5000;
// Long enough to read an error, or to notice and press an undo button.
const VISIBLE_LONG_MS = 9000;

class Toasts {
	list = $state<Toast[]>([]);
	#nextId = 1;

	show(message: string, options: { tone?: Toast['tone']; action?: Toast['action'] } = {}): number {
		const { tone = 'info', action } = options;
		const id = this.#nextId++;
		// One at a time: a newer message is the one that matches what the user just did.
		this.list = [{ id, message, tone, action }];
		setTimeout(() => this.dismiss(id), tone === 'error' || action ? VISIBLE_LONG_MS : VISIBLE_MS);
		return id;
	}

	error(message: string, action?: Toast['action']): number {
		return this.show(message, { tone: 'error', action });
	}

	dismiss(id: number): void {
		this.list = this.list.filter((toast) => toast.id !== id);
	}
}

export const toasts = new Toasts();
