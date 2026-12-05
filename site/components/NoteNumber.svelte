<script lang="ts">
	import type { InstrumentNumber } from "../instruments";

	let { number }: { number: InstrumentNumber } = $props();
</script>

<span data-note={number}>{number}</span>

<style>
	span {
		background: color-mix(
			in srgb,
			var(--note) var(--number-badge-tint),
			var(--surface)
		);
		color: color-mix(in srgb, var(--note) var(--number-badge-ink), black);
		font-weight: 600;
		font-variant-numeric: tabular-nums;
		padding: var(--number-badge-padding);
		border-radius: var(--number-badge-radius);
	}
</style>
