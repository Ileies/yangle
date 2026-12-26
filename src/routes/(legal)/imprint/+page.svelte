<script lang="ts">
	import { resolve } from '$app/paths';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
</script>

<svelte:head>
	<title>Imprint · Yangle</title>
	<meta name="description" content="Who runs Yangle and how to get in touch." />
</svelte:head>

<h1>Imprint</h1>

<h2>Responsible for this website</h2>
<address>
	{data.contact.name}<br />
	<a href="mailto:{data.contact.email}">{data.contact.email}</a>
</address>

<h2>About this website</h2>
<p>
	Yangle is a private, non-commercial project for sorting photos, alone or together. It is free to
	use, shows no advertising and sells nothing. How it handles your data is described on the
	<a href={resolve('/(legal)/privacy')}>privacy page</a>.
</p>

<h2>Photos in albums</h2>
<p>
	The photos in an album come from the people who use it. If a photo should not be here, for example
	because it shows you and you do not agree, write to the address above.
</p>
