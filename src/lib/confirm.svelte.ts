// `await confirmAction({...})` instead of the browser's confirm(), shown by ConfirmDialog.svelte in
// the root layout. Meant for steps that cannot be undone. Everything else gets an undo instead.
export type ConfirmOptions = {
	title: string;
	body: string;
	confirmLabel: string;
	danger?: boolean;
	// Has to be typed before the button works. For what would hurt the most to lose.
	typeToConfirm?: string;
};

class ConfirmState {
	current = $state<ConfirmOptions | null>(null);
	#answer: ((confirmed: boolean) => void) | null = null;

	ask(options: ConfirmOptions): Promise<boolean> {
		this.#answer?.(false);
		this.current = options;
		return new Promise((resolve) => (this.#answer = resolve));
	}

	answer(confirmed: boolean): void {
		this.#answer?.(confirmed);
		this.#answer = null;
		this.current = null;
	}
}

export const confirmState = new ConfirmState();

export function confirmAction(options: ConfirmOptions): Promise<boolean> {
	return confirmState.ask(options);
}
