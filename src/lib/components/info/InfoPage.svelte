<script lang="ts">
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import CompareSlider from '#lib/components/CompareSlider.svelte';
	import Logo from '#lib/components/Logo.svelte';
	import SiteLinks from '#lib/components/SiteLinks.svelte';
	import Wallet from '#lib/components/Wallet.svelte';
	import WaxMark from '#lib/components/WaxMark.svelte';
	import { DECISION_WORDS } from '#lib/decisionMeta.js';
	import { DEMO_BURST, DEMO_CREDITS, DEMO_PHOTOS, DEMO_TOGETHER } from '#lib/demo/photos.js';
	import { themeColor } from '#lib/themeColor.js';
	import { TONES } from '#lib/tones.js';
	import DemoDeck from './DemoDeck.svelte';

	// What Yangle is, for people who don't know it yet. Shown on "/" to everyone who is not signed
	// in, and on "/about" to everyone. The answers about data have to match the privacy page.
	let { signedIn, heicSupported }: { signedIn: boolean; heicSupported: boolean } = $props();

	const title = 'Yangle: speed dating for your photos';
	const description =
		'Go through the photos of a trip or party one by one, alone or together, and download the ones worth keeping. Free, without ads or tracking.';

	$effect(() => themeColor(TONES.sky));

	const STORED = [
		{
			what: 'Your photos',
			detail: 'The files exactly as you upload them, and two smaller copies to show on screen.',
			who: 'The people in the album.',
			gone: 'When the photo or the whole album is deleted.'
		},
		{
			what: 'Time and place',
			detail: 'If your phone saved them in the photo.',
			who: 'The people in the album.',
			gone: 'Together with the photo. If you would rather not share the place, remove it before you upload.'
		},
		{
			what: 'Your decisions',
			detail: 'What you kept and what you discarded.',
			who: 'Only you. If the album is set to one result for all, the others see them on photos where you disagree.',
			gone: 'You can change or reset them at any time.'
		},
		{
			what: 'Your email address',
			detail: 'To sign you in, and to tell you when somebody shares an album with you.',
			who: 'The owner of an album you are in.',
			gone: 'Write to me. There is no button for it yet.'
		},
		{
			what: 'Your profile picture',
			detail: 'Only if you add one.',
			who: 'The people you share an album with.',
			gone: 'When you replace or remove it.'
		},
		{
			what: 'ZIP files',
			detail: 'A download is packed on the server first.',
			who: 'Only you can fetch it.',
			gone: 'Write to me. There is no button for this yet either.'
		}
	];
</script>

<svelte:head>
	<title>{title}</title>
	<meta name="description" content={description} />
	<link rel="canonical" href="{page.url.origin}/" />
	<meta property="og:type" content="website" />
	<meta property="og:title" content={title} />
	<meta property="og:description" content={description} />
	<meta property="og:url" content="{page.url.origin}/" />
	<meta property="og:image" content="{page.url.origin}/preview.jpg" />
	<meta name="twitter:card" content="summary_large_image" />
</svelte:head>

{#snippet start(label: string)}
	{#if signedIn}
		<a href={resolve('/albums')} class="btn btn-lg btn-primary">Go to your albums</a>
	{:else}
		<a href={resolve('/login?redirectTo=/albums/new')} class="btn btn-lg btn-primary">{label}</a>
	{/if}
{/snippet}

<div data-theme="light" class="flood overflow-clip" style:--tone={TONES.sky}>
	<header
		class="mx-auto flex h-18 max-w-7xl items-center justify-between px-5 sm:px-8"
		style="margin-top: env(safe-area-inset-top)"
	>
		<Logo />
		{#if signedIn}
			<a href={resolve('/albums')} class="btn btn-secondary">Your albums</a>
		{:else}
			<a href={resolve('/login')} class="btn btn-secondary">Sign in</a>
		{/if}
	</header>

	<div class="opening mx-auto max-w-7xl px-5 pb-10 sm:px-8 lg:pb-16">
		<h1 class="display text-[clamp(2rem,11.4vw,2.6rem)] sm:text-6xl">
			Speed&nbsp;dating for your photos.
		</h1>
		<div class="intro flex flex-col items-start gap-6">
			<div class="max-w-[30em] space-y-4 text-lg leading-relaxed sm:text-xl sm:leading-relaxed">
				<p>
					Smash or pass? You know this from dating apps. Why not apply it to your gallery as well?
					That thing won't clean itself up, after all.
				</p>
				<p>
					Put the photos of a trip or a party into an album and swipe. Right keeps a photo, left
					discards it. The ones you kept come back as a ZIP, in the quality you uploaded.
				</p>
			</div>
			<div class="flex flex-wrap gap-3">
				{@render start('Create an album')}
				<a href="#data" class="btn btn-lg btn-secondary">What happens to them?</a>
			</div>
		</div>
		<div class="demo"><DemoDeck /></div>
	</div>
</div>

<main>
	<section data-theme="dark" class="bg-ink text-white" aria-labelledby="similar">
		<div
			class="mx-auto grid max-w-7xl items-center gap-10 px-5 py-16 sm:px-8 sm:py-24 lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)] lg:gap-20"
		>
			<div class="print mx-auto w-full max-w-md" style:--edge="0.625rem">
				<CompareSlider
					left={DEMO_BURST.sharp}
					right={DEMO_BURST.shaky}
					ratio={DEMO_BURST.ratio}
					position={56}
					embedded
				/>
			</div>
			<div class="flex flex-col gap-6">
				<h2 id="similar" class="display text-4xl sm:text-5xl">
					Took five to get one good one? Compare them first.
				</h2>
				<p class="max-w-[34em] text-lg leading-relaxed">
					Yangle notices photos that look almost the same and puts them on top of each other, two at
					a time. Drag the line across to see which one is sharp, keep it, and the rest are out of
					the way before you start swiping.
				</p>
				<ul class="mt-4 grid grid-cols-5 gap-2 sm:gap-4" aria-label="An example series">
					{#each DEMO_BURST.series as { src, status }, i (i)}
						<li class="relative">
							<img
								{src}
								alt=""
								loading="lazy"
								class="print aspect-4/5 w-full object-cover {status === 'delete'
									? 'opacity-55'
									: ''}"
								style:--edge="clamp(3px, 0.6vw, 6px)"
							/>
							<WaxMark
								{status}
								class="absolute {status === 'delete'
									? 'inset-1/5 size-3/5'
									: 'right-[-8%] bottom-[-4%] size-3/5'}"
							/>
							<span class="sr-only">{DECISION_WORDS[status].group}</span>
						</li>
					{/each}
				</ul>
			</div>
		</div>
	</section>

	<section data-theme="light" class="flood" style:--tone={TONES.sun} aria-labelledby="together">
		<div
			class="mx-auto grid max-w-7xl items-center gap-x-20 gap-y-10 px-5 py-16 sm:px-8 sm:py-24 lg:grid-cols-[minmax(0,1fr)_minmax(0,36rem)]"
		>
			<div class="flex flex-col gap-6">
				<h2 id="together" class="display text-4xl sm:text-5xl">
					Everyone sorts. You only talk about the ones you see differently.
				</h2>
				<p class="max-w-[34em] text-lg leading-relaxed">
					Invite the others by email or with a link, and let them add their own photos. Each of you
					sorts on your own phone, whenever it suits you. Then either everyone keeps their own
					selection, or Yangle collects the photos you disagree on and you settle those together.
				</p>
			</div>
			<figure class="votes">
				<!-- The column where they disagree lies on white, all the others are settled. -->
				<span class="disputed" style:--column={DEMO_TOGETHER.disputed} aria-hidden="true"></span>
				{#each DEMO_TOGETHER.people as { name, decisions } (name)}
					<p class="name font-semibold">{name}</p>
					<ul class="contents" aria-label="{name} decided">
						{#each decisions as status, i (i)}
							<li class="relative">
								<img
									src={DEMO_TOGETHER.photos[i]}
									alt=""
									loading="lazy"
									class="print aspect-square w-full object-cover"
									style:--edge="clamp(2px, 0.5vw, 5px)"
								/>
								<WaxMark {status} class="absolute inset-1/5 size-3/5" />
								<span class="sr-only">{DECISION_WORDS[status].group}</span>
							</li>
						{/each}
					</ul>
				{/each}
				<figcaption class="talk text-center text-sm font-semibold sm:text-base">
					Talk about this one
				</figcaption>
			</figure>
		</div>
	</section>

	<section id="data" class="scroll-mt-4" aria-labelledby="data-title">
		<div class="mx-auto flex max-w-7xl flex-col gap-12 px-5 py-16 sm:px-8 sm:py-24">
			<div class="grid gap-x-20 gap-y-6 lg:grid-cols-2">
				<h2 id="data-title" class="display text-4xl sm:text-5xl">
					Read this before you give me your photos.
				</h2>
				<div class="flex flex-col gap-4 text-lg leading-relaxed">
					<p>
						Yangle is a private project. I am one person, not a company, and the photos are on a
						server in Germany that I run myself. They are not end-to-end encrypted, so I could
						technically open everything on it. You have to trust me that I don't.
					</p>
					<p>
						There are no ads, no analytics and no newsletter. There is no face recognition, and the
						pages load nothing from other companies.
					</p>
				</div>
			</div>

			<div role="table" aria-labelledby="data-title" class="border-t-2 border-base-content">
				<div
					role="row"
					class="hidden grid-cols-3 gap-10 border-b border-base-content py-3 font-semibold md:grid"
				>
					<span role="columnheader">What is stored</span>
					<span role="columnheader">Who can see it, besides me</span>
					<span role="columnheader">When it is gone</span>
				</div>
				{#each STORED as { what, detail, who, gone } (what)}
					<div
						role="row"
						class="grid gap-x-10 gap-y-3 border-b border-base-300 py-6 leading-relaxed md:grid-cols-3"
					>
						<div role="cell">
							<h3 class="section-title mb-1">{what}</h3>
							<p class="muted">{detail}</p>
						</div>
						<div role="cell">
							<span class="block font-semibold md:hidden">Who can see it, besides me</span>{who}
						</div>
						<div role="cell">
							<span class="block font-semibold md:hidden">When it is gone</span>{gone}
						</div>
					</div>
				{/each}
			</div>

			<p class="max-w-[42em] text-lg leading-relaxed">
				The <a href={resolve('/(legal)/privacy')} class="link">privacy page</a> has every detail,
				including server logs and backups. The
				<a href={resolve('/(legal)/imprint')} class="link">imprint</a> says who I am and how to reach
				me.
			</p>
		</div>
	</section>

	<section
		data-theme="light"
		class="flood overflow-clip"
		style:--tone={TONES.rose}
		aria-labelledby="start"
	>
		<div
			class="mx-auto grid max-w-7xl items-center gap-x-20 gap-y-12 px-5 py-16 sm:px-8 sm:py-24 lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)]"
		>
			<div class="flex flex-col items-start gap-6">
				<h2 id="start" class="display text-4xl sm:text-5xl">Start with twenty photos.</h2>
				<div class="flex max-w-[34em] flex-col gap-4 text-lg leading-relaxed">
					<p>
						That is enough to see whether you like it. It costs nothing, runs in the browser on your
						phone or computer, and you can delete the album again in its settings.
					</p>
					<p>
						{heicSupported
							? 'JPEG, PNG, WebP and HEIC work. Videos do not.'
							: 'JPEG, PNG and WebP work. Videos do not, and neither do iPhone photos in the HEIC format: export those as JPEG first.'}
					</p>
				</div>
				{@render start('Create an album')}
			</div>
			<div class="mx-auto w-full max-w-sm">
				<Wallet tone={TONES.coral} images={[9, 5, 6].map((i) => DEMO_PHOTOS[i].small)}>
					<span class="display text-3xl">Your album</span>
				</Wallet>
			</div>
		</div>
	</section>
</main>

<footer data-theme="dark" class="bg-ink text-white">
	<div
		class="mx-auto flex max-w-7xl flex-col gap-4 px-5 pt-8 sm:px-8"
		style="padding-bottom: calc(env(safe-area-inset-bottom) + 2rem)"
	>
		<SiteLinks about={false} />
		<p class="muted max-w-[60em] text-sm">Sample photos by {DEMO_CREDITS}, on Unsplash.</p>
	</div>
</footer>

<style>
	.opening {
		display: grid;
		gap: 1.75rem;
		grid-template: 'title' 'demo' 'intro' / minmax(0, 1fr);
		padding-top: 0.75rem;
	}
	.opening h1 {
		grid-area: title;
	}
	.intro {
		grid-area: intro;
	}
	.demo {
		grid-area: demo;
		/* Room for the magpie above the photo. */
		padding-top: 6.5rem;
	}
	/* Only from here on is there room for the magpie between the title and the photo. */
	@media (width >= 80rem) {
		.opening {
			grid-template:
				'title demo' min-content
				'intro demo' minmax(0, 1fr) / minmax(0, 1fr) minmax(0, 36rem);
			column-gap: 3rem;
			padding-top: 3.5rem;
		}
		.opening h1 {
			/* Keeps the longest line out of the magpie's way, however wide the column is. */
			max-width: 8.2em;
			/* Next to the magpie, so that the text below starts under its tail. */
			padding-top: 3.75rem;
		}
		.demo {
			padding-top: 8rem;
		}
	}

	.votes {
		position: relative;
		display: grid;
		grid-template: repeat(4, auto) / auto repeat(5, minmax(0, 1fr));
		align-items: center;
		gap: clamp(0.5rem, 1.6vw, 1rem);
	}
	.votes .name {
		padding-right: 0.5rem;
	}
	.votes .disputed {
		/* Absolute, so that it takes no cell away from the photos. */
		position: absolute;
		grid-row: 1 / 4;
		grid-column: calc(var(--column) + 2) / span 1;
		inset: clamp(-0.5rem, -0.8vw, -0.25rem);
		border-radius: 0.25rem;
		background: #fff;
	}
	.votes .name {
		grid-column: 1;
	}
	.votes .talk {
		grid-row: 4;
		grid-column: 4 / 7;
	}
</style>
