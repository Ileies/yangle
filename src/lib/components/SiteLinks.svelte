<script lang="ts">
	import { resolve } from '$app/paths';

	let {
		about = true,
		// For pages that would lose their state when left, such as the login code form.
		newTab = false
	}: { about?: boolean; newTab?: boolean } = $props();

	let target = $derived(newTab ? '_blank' : undefined);
</script>

<nav aria-label="About this website" class="muted -mx-2 flex flex-wrap text-sm">
	{#if about}
		<a href={resolve('/about')} {target} class="link px-2 py-2 link-hover">What is Yangle?</a>
	{/if}
	<a href={resolve('/(legal)/privacy')} {target} class="link px-2 py-2 link-hover">Privacy</a>
	<a href={resolve('/(legal)/imprint')} {target} class="link px-2 py-2 link-hover">Imprint</a>
</nav>
