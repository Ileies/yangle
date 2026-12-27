<script lang="ts">
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import CompareSlider from '#lib/components/CompareSlider.svelte';
	import Logo from '#lib/components/Logo.svelte';
	import Mark from '#lib/components/Mark.svelte';
	import SiteLinks from '#lib/components/SiteLinks.svelte';
	import { DEMO_BURST, DEMO_CREDITS, DEMO_DISPUTED } from '#lib/demo/photos.js';
	import { DecisionStatus } from '#lib/types.js';
	import DemoDeck from './DemoDeck.svelte';

	// What Yangle is, for people who don't know it yet. Shown on "/" to everyone who is not signed
	// in, and on "/about" to everyone. The answers about data have to match the privacy page.
	let { signedIn, heicSupported }: { signedIn: boolean; heicSupported: boolean } = $props();

	const title = 'Yangle: sort your photos by swiping';
	const description =
		'Swipe through the photos of a trip or party, alone or together, and download the ones worth keeping. Free, without ads or tracking.';
</script>

<svelte:head>
	<title>{title}</title>
	<meta name="description" content={description} />
	<link rel="canonical" href="{page.url.origin}/" />
	<meta property="og:type" content="website" />
	<meta property="og:title" content={title} />
	<meta property="og:description" content={description} />
	<meta property="og:url" content="{page.url.origin}/" />
	<meta property="og:image" content="{page.url.origin}/og.jpg" />
	<meta name="twitter:card" content="summary_large_image" />
</svelte:head>

{#snippet start(label: string)}
	{#if signedIn}
		<a href={resolve('/albums')} class="btn btn-primary btn-lg">Go to your albums</a>
	{:else}
		<a href={resolve('/login?redirectTo=/albums/new')} class="btn btn-primary btn-lg">{label}</a>
	{/if}
{/snippet}

{#snippet answer(question: string, text: string)}
	<div class="flex flex-col gap-1.5">
		<dt class="section-title">{question}</dt>
		<dd class="muted leading-relaxed">{text}</dd>
	</div>
{/snippet}

<header class="mx-auto flex h-18 max-w-6xl items-center justify-between px-4 sm:px-6">
	<Logo />
	{#if signedIn}
		<a href={resolve('/albums')} class="btn btn-secondary">Your albums</a>
	{:else}
		<a href={resolve('/login')} class="btn btn-secondary">Sign in</a>
	{/if}
</header>

<main class="mx-auto max-w-6xl sm:px-6">
	<div class="grid items-center gap-10 pt-6 lg:grid-cols-2 lg:gap-14 lg:pt-10">
		<div class="flex flex-col items-start gap-6 px-4 sm:px-0">
			<h1
				class="text-[2.6rem] leading-[1.02] font-bold tracking-[-0.032em] sm:text-6xl lg:text-[4.1rem]"
			>
				Swipe through the photos. Keep the good ones.
			</h1>
			<p class="muted max-w-[34em] text-lg leading-relaxed">
				After a trip or a party there are hundreds of photos, and nobody wants to sort them. Yangle
				shows them one by one. Right keeps a photo, left discards it. In the end you download the
				ones you kept.
			</p>
			<div class="flex flex-col items-start gap-3">
				{@render start('Create an album')}
				<p class="muted">
					Free, without a password. First read
					<a href="#data" class="link text-base-content">what happens to your photos</a>.
				</p>
			</div>
		</div>
		<DemoDeck />
	</div>

	<section
		class="grid items-center gap-8 px-4 pt-20 sm:px-0 sm:pt-28 md:grid-cols-2 md:gap-14"
		aria-labelledby="similar"
	>
		<div class="flex flex-col gap-4 md:order-2">
			<h2 id="similar" class="text-3xl font-bold tracking-[-0.025em] sm:text-4xl">
				Five shots of the same moment? Pick one.
			</h2>
			<p class="muted max-w-[34em] text-lg leading-relaxed">
				Yangle finds photos that look almost the same and shows them in pairs before you start
				swiping. Drag the line to compare them, then keep the better one, or both.
			</p>
		</div>
		<div class="mx-auto w-full max-w-sm">
			<CompareSlider
				left={DEMO_BURST.sharp}
				right={DEMO_BURST.shaky}
				ratio={DEMO_BURST.ratio}
				position={56}
				embedded
			/>
		</div>
	</section>

	<section
		class="grid items-center gap-8 px-4 pt-20 sm:px-0 sm:pt-28 md:grid-cols-2 md:gap-14"
		aria-labelledby="together"
	>
		<div class="flex flex-col gap-4">
			<h2 id="together" class="text-3xl font-bold tracking-[-0.025em] sm:text-4xl">
				Sort together, and only talk about the ones you disagree on.
			</h2>
			<p class="muted max-w-[34em] text-lg leading-relaxed">
				Invite others by email or with a link. They can add their photos too. Everyone swipes on
				their own phone, whenever it suits them. If you want one result for all of you, Yangle then
				collects the photos where your decisions differ.
			</p>
		</div>
		<figure class="mx-auto w-full max-w-sm">
			<div class="relative overflow-hidden rounded-box" data-theme="dark">
				<img
					src={DEMO_DISPUTED.src}
					alt={DEMO_DISPUTED.alt}
					loading="lazy"
					class="aspect-[4/5] w-full object-cover"
				/>
				<div
					class="absolute inset-x-0 bottom-0 flex flex-wrap gap-2 bg-gradient-to-t from-black/75 to-transparent p-4 pt-16 font-semibold"
				>
					<span
						class="flex items-center gap-2 rounded-full bg-base-100 py-1.5 pr-4 pl-2.5 text-base-content"
					>
						<Mark status={DecisionStatus.Favorite} filled class="size-5 text-favorite" /> Mia
					</span>
					<span
						class="flex items-center gap-2 rounded-full bg-base-100 py-1.5 pr-4 pl-2.5 text-base-content"
					>
						<Mark status={DecisionStatus.Delete} class="size-5 text-discard" /> Jonas
					</span>
				</div>
			</div>
			<figcaption class="sr-only">
				An example: Mia marked this photo as a favorite, Jonas discarded it.
			</figcaption>
		</figure>
	</section>

	<section
		id="data"
		class="mt-20 scroll-mt-6 bg-base-200 px-4 py-14 sm:mt-28 sm:rounded-3xl sm:px-10 sm:py-16"
		aria-labelledby="data-title"
	>
		<div class="flex max-w-[44em] flex-col gap-4">
			<h2 id="data-title" class="text-3xl font-bold tracking-[-0.025em] sm:text-4xl">
				What happens to your photos
			</h2>
			<p class="muted text-lg leading-relaxed">
				Yangle is a private project by one person, not a company. It is fair to ask a few questions
				before you upload anything.
			</p>
		</div>
		<dl class="mt-10 grid gap-x-12 gap-y-9 md:grid-cols-2">
			{@render answer(
				'Who can see them?',
				'Only the people you invite to the album. I run the server, so technically I could open the files as well. They are not end-to-end encrypted.'
			)}
			{@render answer(
				'Where are they?',
				'On a server in Germany that I run myself. The connection to it is encrypted.'
			)}
			{@render answer(
				'What do you need from me?',
				'Your email address, to sign you in and to tell you when somebody shares an album with you. There is no password and no newsletter.'
			)}
			{@render answer(
				'Do you track me?',
				'No. There are no ads and no analytics, and the pages load nothing from other companies.'
			)}
			{@render answer(
				'Does swiping left delete a photo?',
				'No, it only marks it, and you can change that at any time. A photo is gone once you, or someone you allowed to add photos, deletes it from the album.'
			)}
			{@render answer(
				'What about the place where a photo was taken?',
				'Photos are kept exactly as you upload them, including the time and place your phone saved in them. Everyone in the album can see that. If you do not want this, remove the place before you upload.'
			)}
			{@render answer(
				'How do I get rid of everything?',
				'Delete the album, and its photos are removed from the server. Your account and the ZIP files made for downloads have no such button yet. Write to me and I will delete them.'
			)}
			{@render answer(
				'Which photos work?',
				heicSupported
					? 'JPEG, PNG, WebP and HEIC. You download them in the quality you uploaded. Videos do not work.'
					: 'JPEG, PNG and WebP. You download them in the quality you uploaded. Videos do not work, and neither do iPhone photos in the HEIC format. Export those as JPEG first.'
			)}
		</dl>
		<p class="mt-10">
			The <a href={resolve('/(legal)/privacy')} class="link">privacy page</a> has every detail, and
			the
			<a href={resolve('/(legal)/imprint')} class="link">imprint</a> says who I am.
		</p>
	</section>

	<section
		class="flex flex-col items-start gap-6 px-4 py-20 sm:items-center sm:py-24 sm:text-center"
	>
		<h2 class="text-3xl font-bold tracking-[-0.025em] sm:text-4xl">Start with a small album.</h2>
		<p class="muted max-w-[34em] text-lg leading-relaxed">
			Twenty photos are enough to see whether you like it. You can delete the album again in its
			settings.
		</p>
		{@render start('Create an album')}
	</section>
</main>

<footer class="border-t border-base-300">
	<div
		class="mx-auto flex max-w-6xl flex-col gap-3 px-4 pt-6 sm:px-6"
		style="padding-bottom: calc(env(safe-area-inset-bottom) + 2rem)"
	>
		<SiteLinks about={false} />
		<p class="muted text-xs">Sample photos by {DEMO_CREDITS} on Unsplash.</p>
	</div>
</footer>
