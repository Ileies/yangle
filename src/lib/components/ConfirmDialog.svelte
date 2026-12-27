<script lang="ts">
	import { confirmState } from '#lib/confirm.svelte.js';

	let dialog: HTMLDialogElement | undefined = $state();
	let typed = $state('');

	$effect(() => {
		if (confirmState.current && !dialog?.open) {
			typed = '';
			dialog?.showModal();
		}
		if (!confirmState.current && dialog?.open) dialog.close();
	});
</script>

<!-- Escape and a click next to the box both close the dialog, which counts as "no". -->
<dialog
	bind:this={dialog}
	class="modal modal-bottom sm:modal-middle"
	aria-labelledby="confirm-title"
	onclose={() => confirmState.answer(false)}
>
	{#if confirmState.current}
		{@const { title, body, confirmLabel, danger, typeToConfirm } = confirmState.current}
		<div class="modal-box flex flex-col gap-5">
			<div class="flex flex-col gap-2">
				<h2 id="confirm-title" class="section-title">{title}</h2>
				<p class="muted">{body}</p>
			</div>
			{#if typeToConfirm}
				<label class="flex flex-col gap-2">
					<span>Type <strong class="break-words">{typeToConfirm}</strong> to confirm.</span>
					<input type="text" autocomplete="off" bind:value={typed} class="input w-full" />
				</label>
			{/if}
			<div class="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
				<!-- svelte-ignore a11y_autofocus -->
				<button
					type="button"
					class="btn btn-secondary"
					autofocus
					onclick={() => confirmState.answer(false)}>Cancel</button
				>
				<button
					type="button"
					class="btn {danger ? 'btn-error' : 'btn-primary'}"
					disabled={typeToConfirm !== undefined && typed.trim() !== typeToConfirm.trim()}
					onclick={() => confirmState.answer(true)}>{confirmLabel}</button
				>
			</div>
		</div>
		<form method="dialog" class="modal-backdrop"><button tabindex="-1">Cancel</button></form>
	{/if}
</dialog>
