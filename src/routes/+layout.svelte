<script lang="ts">
	import '../app.css';
	import ConfirmDialog from '#lib/components/ConfirmDialog.svelte';
	import NavigationProgress from '#lib/components/NavigationProgress.svelte';
	import Toaster from '#lib/components/Toaster.svelte';

	let { children }: { children: import('svelte').Snippet } = $props();
</script>

{@render children()}

<NavigationProgress />
<ConfirmDialog />
<Toaster />
