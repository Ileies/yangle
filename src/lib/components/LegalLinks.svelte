<script lang="ts">
	import { resolve } from '$app/paths';

	// `newTab` is for pages that would lose their state when left, such as the login code form.
	let { newTab = false }: { newTab?: boolean } = $props();

	let target = $derived(newTab ? '_blank' : undefined);
</script>

<nav aria-label="Legal" class="flex justify-center gap-4 text-xs text-base-content/60">
	<a href={resolve('/(legal)/privacy')} {target} class="link link-hover">Privacy</a>
	<a href={resolve('/(legal)/imprint')} {target} class="link link-hover">Imprint</a>
</nav>
