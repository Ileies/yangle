// What is open and wants to colour the browser and status bar, the latest last. A list, because the
// next page may already be there when the previous one goes.
const wanted: { color: string }[] = [];
let defaults: string[] | undefined;

// Colours the browser and status bar like the page or stage that is open. Returns the way back, so
// that it can be the body of an effect.
export function themeColor(color: string): () => void {
	const entry = { color };
	wanted.push(entry);
	apply();
	return () => {
		wanted.splice(wanted.indexOf(entry), 1);
		apply();
	};
}

function apply(): void {
	const metas = [...document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')];
	defaults ??= metas.map((meta) => meta.content);
	const color = wanted.at(-1)?.color;
	metas.forEach((meta, i) => (meta.content = color ?? defaults?.[i] ?? meta.content));
}
