<script lang="ts">
	let { dialogEl = $bindable() }: { dialogEl?: HTMLDialogElement } = $props();
</script>

<dialog bind:this={dialogEl} class="modal modal-bottom sm:modal-middle" aria-labelledby="wechat">
	<div class="modal-box flex flex-col gap-5">
		<div class="flex flex-col gap-2">
			<h2 id="wechat" class="section-title">WeChat can't download files</h2>
			<p class="muted">
				Tap <strong class="text-base-content">⋯</strong> at the top right and choose
				<strong class="text-base-content">Open in Browser</strong>. Then download again from there.
			</p>
		</div>
		<form method="dialog"><button class="btn w-full btn-primary">Got it</button></form>
	</div>
	<form method="dialog" class="modal-backdrop"><button tabindex="-1">Close</button></form>
</dialog>
