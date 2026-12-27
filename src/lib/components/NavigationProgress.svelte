<script lang="ts">
	import { navigating } from '$app/state';

	// Only for navigations that take noticeably long, which they do on a slow connection.
	const SHOW_AFTER_MS = 200;
	let visible = $state(false);

	$effect(() => {
		if (!navigating.to) return;
		const timer = setTimeout(() => (visible = true), SHOW_AFTER_MS);
		return () => {
			clearTimeout(timer);
			visible = false;
		};
	});
</script>

{#if visible}
	<div role="status" class="fixed inset-x-0 top-0 z-50 h-0.5 overflow-hidden">
		<div class="bar h-full bg-accent"></div>
		<span class="sr-only">Loading</span>
	</div>
{/if}

<style>
	.bar {
		transform-origin: left;
		animation: creep 8s cubic-bezier(0.1, 0.8, 0.2, 1) forwards;
	}
	@keyframes creep {
		from {
			transform: scaleX(0.08);
		}
		to {
			transform: scaleX(0.95);
		}
	}
</style>
