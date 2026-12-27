<script lang="ts">
	let { wordmark = true }: { wordmark?: boolean } = $props();
</script>

<span class="inline-flex items-center gap-2.5">
	<svg viewBox="0 0 32 32" aria-hidden="true" class="size-8 shrink-0">
		<rect width="32" height="32" rx="8" class="fill-base-content" />
		<rect x="9" y="6.5" width="14" height="19" rx="3" class="fill-base-100" />
		<path
			d="M12 12.2L16 17L20 12.2M16 17V21"
			fill="none"
			class="stroke-base-content"
			stroke-width="2.1"
			stroke-linecap="round"
			stroke-linejoin="round"
		/>
		<circle cx="12" cy="12.2" r="1.7" class="fill-discard" />
		<circle cx="20" cy="12.2" r="1.7" class="fill-keep" />
	</svg>
	{#if wordmark}<span class="text-lg font-bold tracking-tight">Yangle</span>{/if}
</span>
