// Decisions are saved in the background, so leaving the deck can overtake the last of them. The
// deck announces that here, and the next page loads its data again once everything has arrived.
let unsettled: Promise<void> | null = null;

export function leaveWithUnsavedWork(saved: Promise<void>): void {
	unsettled = saved;
}

export async function refreshOnceSaved(refresh: () => Promise<void>): Promise<void> {
	const saved = unsettled;
	unsettled = null;
	if (!saved) return;
	await saved;
	await refresh();
}
