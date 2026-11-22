<script lang="ts">
	import type { Snippet } from "svelte";
	import { numberFor, type InstrumentNumber } from "../instruments";
	import { whistleMelody, whistleNotes } from "../notes";
	import type { Slug } from "../slugs";
	import MelodyTrack from "./MelodyTrack.svelte";
	import SpeedButton from "./SpeedButton.svelte";

	interface Props {
		/** The carol's slug: its data/carols/<slug>.json filename; null shows an empty tally. */
		slug: Slug | null;
		/** Shown in the top left in place of the carol's title. */
		title?: Snippet;
	}

	let { slug, title }: Props = $props();

	const NUMBERS: InstrumentNumber[] = [1, 2, 3, 4, 5, 6, 7, 8];

	const melody = $derived(slug === null ? null : whistleMelody(slug));
	const notes = $derived(melody === null ? [] : whistleNotes(melody));

	function tally(upTo: number): number[] {
		const counts = NUMBERS.map(() => 0);
		for (const note of notes)
			if (note.sounds < upTo) counts[numberFor(note.whistle) - 1] += 1;
		return counts;
	}

	/** The full song's busiest number, so the bars grow into a scale that never changes. */
	const most = $derived(Math.max(...tally(melody?.slots.length ?? 0)));

	/** Back to the start whenever the carol changes. */
	let at = $derived.by(() => {
		void slug;
		return 0;
	});
	let speed = $state(1);

	/** A note counts once its slot sounds, so scrubbing either way recounts. */
	const counts = $derived(tally(at));
	const latest = $derived.by(() => {
		const whistle = notes.findLast((note) => note.sounds < at)?.whistle;
		return whistle && numberFor(whistle);
	});
</script>

<figure class="tally">
	<figcaption class="title">
		{#if title}
			{@render title()}
		{:else}
			<span class="name">{melody?.title}</span>
		{/if}
	</figcaption>

	<ol class="bars">
		{#each NUMBERS as number (number)}
			{@const count = counts[number - 1]}
			<li
				class:latest={number === latest}
				data-note={number}
				style:--share={most === 0 ? 0 : count / most}
				aria-label="{number}: {count} notes"
			>
				<span class="column">
					<span class="bar"><span class="count">{count}</span></span>
				</span>
				<span class="number">{number}</span>
			</li>
		{/each}
	</ol>

	<!-- A new carol gets a new track, which stops the old one's playback. -->
	{#key slug}
		<MelodyTrack
			melodies={melody === null ? [] : [melody]}
			{speed}
			bind:at
			skippable
		>
			<SpeedButton speeds={[1, 2]} bind:speed disabled={melody === null} />
		</MelodyTrack>
	{/key}
</figure>

<style>
	.tally {
		margin: var(--picker-margin) 0;
	}

	.title {
		margin-bottom: var(--tally-title-margin);
		font-size: var(--tally-title-font-size);
	}

	/* Bordered like the picker's select, which takes this spot in CarolPicker. */
	.name {
		display: inline-block;
		padding: var(--toggle-padding);
		border: var(--toggle-border) solid var(--toggle-border-color);
		border-radius: var(--toggle-radius);
		color: var(--ink);
	}

	.bars {
		display: flex;
		justify-content: center;
		align-items: end;
		gap: var(--tally-gap);
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.bars li {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: var(--number-gap);
	}

	/* A fixed height, so the figure doesn't grow and push the page as the bars rise. */
	.column {
		display: flex;
		align-items: end;
		height: var(--tally-height);
	}

	/* The busiest bar fills the column. */
	.bar {
		position: relative;
		width: var(--tally-bar-width);
		height: calc(var(--share) * 100%);
		border-radius: var(--tally-bar-radius) var(--tally-bar-radius) 0 0;
		background: color-mix(
			in srgb,
			var(--note) var(--tally-bar-tint),
			var(--surface)
		);
		transition:
			height var(--tally-duration),
			background-color var(--tally-duration);
	}

	/* Shown on hover only, floating above the bar so it takes no room from the column. */
	.count {
		position: absolute;
		bottom: calc(100% + var(--number-gap));
		left: 50%;
		translate: -50%;
		visibility: hidden;
		color: var(--ink);
		font-variant-numeric: tabular-nums;
	}

	.bars li:hover .count {
		visibility: visible;
	}

	.number {
		color: var(--number-color);
		font-variant-numeric: tabular-nums;
	}

	.latest .bar {
		background: var(--note);
	}

	.latest .number {
		color: var(--note);
	}
</style>
