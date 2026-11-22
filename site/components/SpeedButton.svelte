<script lang="ts">
	interface Props {
		/** The speeds a press steps through, wrapping back to the first after the last. */
		speeds: number[];
		/** The playback speed multiplier, one of `speeds`. */
		speed: number;
		disabled?: boolean;
	}

	let { speeds, speed = $bindable(), disabled = false }: Props = $props();

	function step() {
		speed = speeds[(speeds.indexOf(speed) + 1) % speeds.length];
	}
</script>

<button
	class="speed"
	aria-label="Speed"
	aria-pressed={speed > 1}
	{disabled}
	onclick={step}
>
	{speed}×
</button>

<style>
	.speed {
		padding: var(--toggle-padding);
		border: var(--toggle-border) solid var(--toggle-border-color);
		border-radius: var(--toggle-radius);
		background: none;
		color: var(--toggle-color);
		font: inherit;
		font-variant-numeric: tabular-nums;
		cursor: pointer;
		transition:
			background-color var(--toggle-duration),
			color var(--toggle-duration);
	}

	/* Unpressed only: pressed text is already light on an ink background. */
	.speed[aria-pressed="false"]:hover:enabled {
		color: var(--ink);
	}

	.speed:disabled {
		opacity: var(--track-past-opacity);
		cursor: default;
	}

	.speed[aria-pressed="true"] {
		border-color: var(--toggle-active-bg);
		background: var(--toggle-active-bg);
		color: var(--toggle-active-color);
	}

	.speed:focus-visible {
		outline: 2px solid var(--focus-color);
		outline-offset: 2px;
	}
</style>
