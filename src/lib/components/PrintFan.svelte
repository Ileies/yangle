<script lang="ts">
	// A few prints fanned out, as decoration next to a title. Up to three, the first one in front.
	let {
		prints,
		class: className = ''
	}: { prints: { src: string; ratio: number }[]; class?: string } = $props();

	const PLACES = [
		{ x: '-50%', y: '-50%', turn: -3 },
		{ x: '-104%', y: '-60%', turn: -11 },
		{ x: '2%', y: '-42%', turn: 8 }
	];
</script>

<div aria-hidden="true" class="fan {className}">
	{#each prints.slice(0, 3).toReversed() as { src, ratio }, i (i)}
		{@const place = PLACES[Math.min(prints.length, 3) - 1 - i]}
		<img
			{src}
			alt=""
			draggable="false"
			class="print"
			style:aspect-ratio={ratio}
			style:height="{ratio < 1 ? 94 : 68}cqh"
			style:transform="translate({place.x}, {place.y}) rotate({place.turn}deg)"
		/>
	{/each}
</div>

<style>
	.fan {
		position: relative;
		container-type: size;
		pointer-events: none;
	}
	.print {
		position: absolute;
		top: 50%;
		left: 50%;
		max-width: none;
		object-fit: cover;
		--edge: clamp(4px, 1.6cqh, 10px);
	}
</style>
