<script lang="ts">
	// The magpie of the install icons, cropped and without the white, for the paper colours.
	import logo from './logo.svg';

	let { wordmark = true }: { wordmark?: boolean } = $props();
</script>

<span class="inline-flex items-center gap-2.5">
	<img src={logo} alt="" width="947" height="923" class="h-10 w-auto shrink-0" />
	{#if wordmark}<span class="display text-xl">Yangle</span>{/if}
</span>
