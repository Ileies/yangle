<script lang="ts">
	import InfoPage from '#lib/components/info/InfoPage.svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
</script>

<InfoPage signedIn={false} heicSupported={data.heicSupported} />
