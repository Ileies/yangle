<script lang="ts">
	import { KeyRound, LogIn, Send } from '@lucide/svelte';
	import LegalLinks from '#lib/components/LegalLinks.svelte';
	import type { ActionData, PageData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();

	// A failed attempt leaves the address of the page without its parameters.
	let redirectTo = $derived(form?.redirectTo ?? data.redirectTo ?? '');
</script>

<svelte:head>
	<title>Sign in — Yangle</title>
</svelte:head>

<div class="flex min-h-full flex-col items-center justify-center gap-6 p-6">
	<h1 class="text-2xl font-semibold">Sign in to Yangle</h1>

	{#if form?.sent}
		<p class="max-w-sm text-center text-base-content/70">
			We sent a login link to <span class="font-medium text-base-content">{form.email}</span>. Check
			your inbox (and spam folder). On another device, enter the code from the email instead. Both
			expire in 15 minutes.
		</p>
		<form method="POST" action="?/code" class="flex w-full max-w-sm flex-col gap-3">
			<input type="hidden" name="email" value={form.email} />
			<input
				type="text"
				name="code"
				placeholder="123456"
				inputmode="numeric"
				autocomplete="one-time-code"
				maxlength="6"
				pattern="[0-9]*"
				required
				class="input input-bordered w-full text-center font-mono text-2xl tracking-widest"
			/>
			{#if form.codeError}
				<p class="text-sm text-error">{form.codeError}</p>
			{/if}
			<button type="submit" class="btn btn-primary w-full"
				><KeyRound class="size-4" /> Sign in</button
			>
		</form>
	{:else}
		<form method="POST" action="?/send" class="flex w-full max-w-sm flex-col gap-3">
			<input type="hidden" name="redirectTo" value={redirectTo} />
			<input
				type="email"
				name="email"
				placeholder="you@example.com"
				autocomplete="email"
				inputmode="email"
				required
				value={form?.email ?? ''}
				class="input input-bordered w-full"
			/>
			{#if form?.error ?? data.error}
				<p class="text-sm text-error">{form?.error ?? data.error}</p>
			{/if}
			<button type="submit" class="btn btn-primary w-full"
				><Send class="size-4" /> Send login link</button
			>
		</form>
		{#if data.rizinosEnabled}
			<div class="divider mx-auto my-0 w-full max-w-sm text-sm text-base-content/60">or</div>
			<form method="POST" action="?/rizinos" class="w-full max-w-sm">
				<input type="hidden" name="redirectTo" value={redirectTo} />
				<button type="submit" class="btn btn-outline w-full"
					><LogIn class="size-4" /> Login with RizinOS</button
				>
			</form>
		{/if}
	{/if}

	<LegalLinks newTab />
</div>
