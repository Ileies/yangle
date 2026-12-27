<script lang="ts">
	import { onMount, tick } from 'svelte';
	import { enhance } from '$app/forms';
	import { LogIn } from '@lucide/svelte';
	import FormPage from '#lib/components/FormPage.svelte';
	import MagpieWithPrint from '#lib/components/MagpieWithPrint.svelte';
	import { LOGIN_CODE_LENGTH, MAGIC_LINK_RESEND_COOLDOWN_MS } from '#lib/constants.js';
	import surf from '#lib/demo/surf.webp';
	import type { ActionData, PageData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();

	// A failed attempt leaves the address of the page without its parameters.
	let redirectTo = $derived(form?.redirectTo ?? data.redirectTo ?? '');
	let changingEmail = $state(false);
	let waitingForCode = $derived(!!form?.sent && !changingEmail);

	let sending = $state(false);
	let checking = $state(false);
	let code = $state('');
	let codeForm: HTMLFormElement | undefined = $state();

	// When the server accepts another request for the same address.
	let resendAt = $state(0);
	let now = $state(0);
	let secondsLeft = $derived(Math.max(0, Math.ceil((resendAt - now) / 1000)));

	function startCooldown(): void {
		now = Date.now();
		resendAt = now + MAGIC_LINK_RESEND_COOLDOWN_MS;
	}

	onMount(() => {
		if (form?.sent) startCooldown();
		const timer = setInterval(() => (now = Date.now()), 1000);
		return () => clearInterval(timer);
	});

	async function onCodeInput(event: Event & { currentTarget: HTMLInputElement }): Promise<void> {
		// Copied codes often bring a space along.
		code = event.currentTarget.value.replace(/\D/g, '').slice(0, LOGIN_CODE_LENGTH);
		event.currentTarget.value = code;
		if (code.length < LOGIN_CODE_LENGTH || checking) return;
		await tick();
		codeForm?.requestSubmit();
	}
</script>

{#snippet sendEnhanced(label: string, className: string, disabled: boolean)}
	<button type="submit" class={className} disabled={disabled || sending}>
		{#if sending}<span class="loading loading-sm loading-spinner"></span>{/if}
		{label}
	</button>
{/snippet}

<FormPage title="Sign in" newTab={waitingForCode}>
	{#snippet picture()}
		<MagpieWithPrint src={surf} class="-mt-6 ml-auto w-44 lg:mx-auto lg:w-full lg:max-w-lg" />
	{/snippet}
	{#if waitingForCode && form?.sent}
		<div class="flex flex-col gap-3">
			<h1 class="page-title">Check your email.</h1>
			<p class="text-lg leading-relaxed">
				We sent a code to <strong class="font-semibold break-all">{form.email}</strong>. Enter it
				here, or open the link in the email. Both work for 15 minutes.
			</p>
		</div>

		<form
			bind:this={codeForm}
			method="POST"
			action="?/code"
			class="flex flex-col gap-3"
			use:enhance={() => {
				checking = true;
				return async ({ update, result }) => {
					await update({ reset: false });
					checking = false;
					if (result.type === 'failure') code = '';
				};
			}}
		>
			<input type="hidden" name="email" value={form.email} />
			<label class="font-semibold" for="code">{LOGIN_CODE_LENGTH}-digit code</label>
			<!-- svelte-ignore a11y_autofocus -->
			<input
				id="code"
				type="text"
				name="code"
				value={code}
				oninput={onCodeInput}
				inputmode="numeric"
				autocomplete="one-time-code"
				pattern="[0-9 ]*"
				autofocus
				required
				readonly={checking}
				aria-invalid={form.codeError ? 'true' : undefined}
				aria-describedby={form.codeError ? 'code-error' : undefined}
				class="input h-18 w-full text-center text-3xl font-semibold tracking-[0.35em]"
			/>
			{#if form.codeError}
				<p id="code-error" role="alert" class="font-semibold">{form.codeError}</p>
			{/if}
			<button type="submit" class="btn w-full btn-lg btn-primary" disabled={checking}>
				{#if checking}<span class="loading loading-sm loading-spinner"></span>{/if}
				Sign in
			</button>
		</form>

		<div class="flex flex-col items-start gap-1">
			<p class="muted text-sm">Nothing there? Look in the spam folder, or:</p>
			<form
				method="POST"
				action="?/send"
				use:enhance={() => {
					sending = true;
					return async ({ update }) => {
						await update({ reset: false });
						sending = false;
						code = '';
						startCooldown();
					};
				}}
			>
				<input type="hidden" name="email" value={form.email} />
				<input type="hidden" name="redirectTo" value={redirectTo} />
				{@render sendEnhanced(
					secondsLeft > 0 ? `Send a new code in ${secondsLeft} s` : 'Send a new code',
					'btn btn-ghost -ml-3 px-3',
					secondsLeft > 0
				)}
			</form>
			<button
				type="button"
				class="btn -ml-3 px-3 btn-ghost"
				onclick={() => {
					changingEmail = true;
					code = '';
				}}>Use a different email address</button
			>
		</div>
	{:else}
		<div class="flex flex-col gap-3">
			<h1 class="page-title">
				{data.joining ? 'Sign in to join the album.' : 'Sign in with your email address.'}
			</h1>
			<p class="text-lg leading-relaxed">
				You get a code by email, and there is no password. If you are new here, that creates your
				account.
			</p>
		</div>

		<form
			method="POST"
			action="?/send"
			class="flex flex-col gap-3"
			use:enhance={() => {
				sending = true;
				return async ({ update }) => {
					await update({ reset: false });
					sending = false;
					changingEmail = false;
					startCooldown();
				};
			}}
		>
			<input type="hidden" name="redirectTo" value={redirectTo} />
			<label class="font-semibold" for="email">Email address</label>
			<!-- svelte-ignore a11y_autofocus -->
			<input
				id="email"
				type="email"
				name="email"
				placeholder="you@example.com"
				autocomplete="email"
				inputmode="email"
				autofocus
				required
				value={form?.email ?? ''}
				aria-describedby={(form?.error ?? data.error) ? 'email-error' : undefined}
				class="input h-14 w-full text-lg"
			/>
			{#if form?.error ?? data.error}
				<p id="email-error" role="alert" class="font-semibold">{form?.error ?? data.error}</p>
			{/if}
			{@render sendEnhanced('Send me a code', 'btn btn-primary btn-lg w-full', false)}
		</form>

		{#if data.rizinosEnabled}
			<form method="POST" action="?/rizinos">
				<input type="hidden" name="redirectTo" value={redirectTo} />
				<button type="submit" class="btn w-full btn-lg btn-secondary">
					<LogIn class="size-5" /> Login with RizinOS
				</button>
			</form>
		{/if}
	{/if}
</FormPage>
