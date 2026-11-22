<script lang="ts">
	import { scaleLinear } from "d3-scale";
	import { onMount } from "svelte";
	import { cubicOut } from "svelte/easing";
	import { carols } from "../../src/carols";
	import { numberFor, type InstrumentNumber } from "../instruments";
	import { whistleMelody, whistleNotes } from "../notes";
	import { slugFor } from "../sheets";
	import { melodyAt, melodyStarts, withRest } from "../../src/timeline";
	import MelodyTrack from "./MelodyTrack.svelte";
	import SpeedButton from "./SpeedButton.svelte";

	const NUMBERS: InstrumentNumber[] = [1, 2, 3, 4, 5, 6, 7, 8];

	/** How long, in slots, a line's newest step takes to rise to its count; a number never sounds twice in one slot. */
	const RISE = 1;

	/** The fewest counts the y axis spans, so it holds still while the first notes come in. */
	const MIN_SPAN = 10;

	/** The rest between one carol and the next, in slots: a bar of 4/4. */
	const GAP = 16;

	/** Every included carol, alphabetically, as the whistles play it, each but the last followed by a rest. */
	const melodies = carols.map((carol, index) => {
		const melody = whistleMelody(slugFor(carol.slug));
		return index < carols.length - 1 ? withRest(melody, GAP) : melody;
	});
	const starts = melodyStarts(melodies);

	/** Every note on the joined timeline, in order: when it sounds and the number that plays it. */
	const notes = melodies.flatMap((melody, index) =>
		whistleNotes(melody).map((note) => ({
			sounds: starts[index] + note.sounds,
			number: numberFor(note.whistle)
		}))
	);

	/** Each number's notes, in order; a note's place in its list is the number's count once it sounds. */
	const lines = NUMBERS.map((number) => ({
		number,
		sounds: notes
			.filter((note) => note.number === number)
			.map((note) => note.sounds)
	}));

	let at = $state(0);
	let speed = $state(1);
	let width = $state(0);
	let plot: HTMLElement;
	/** The widest a slot is drawn, in px; `--race-max-slot` is registered as a length so it resolves. */
	let maxSlot = $state(1);

	onMount(() => {
		maxSlot = parseFloat(
			getComputedStyle(plot).getPropertyValue("--race-max-slot")
		);
	});
	let height = $state(0);

	const title = $derived(melodies[melodyAt(starts, at)].title);
	const latest = $derived(notes.findLast((note) => note.sounds < at)?.number);
	const counts = $derived(
		lines.map((line) => line.sounds.filter((sounds) => sounds < at).length)
	);
	/** Each line's height at the position: its count, less what its newest step has still to rise. */
	const heads = $derived(
		lines.map((line, index) => {
			const count = counts[index];
			if (count === 0) return 0;
			const rising = (at - line.sounds[count - 1]) / RISE;
			return count - 1 + cubicOut(Math.min(rising, 1));
		})
	);
	/** The lines with the latest number's last, so it draws over the rest. */
	const drawn = $derived(
		lines
			.map((line, index) => ({
				...line,
				count: counts[index],
				head: heads[index]
			}))
			.sort((a, b) => Number(a.number === latest) - Number(b.number === latest))
	);
	/** The numbers that show a label: each count above 0 labels only the number that reached it last. */
	const labelled = $derived(
		new Set(
			drawn
				.filter(
					(line) =>
						line.count > 0 &&
						!drawn.some(
							(other) =>
								other.count === line.count &&
								other.sounds[other.count - 1] > line.sounds[line.count - 1]
						)
				)
				.map((line) => line.number)
		)
	);

	/** The x axis grows with the position; the y axis with the leader, so its counts scroll down. */
	const x = $derived(
		scaleLinear()
			.domain([0, Math.max(at, width / maxSlot)])
			.range([0, width])
	);
	const y = $derived(
		scaleLinear()
			.domain([0, Math.max(...heads, MIN_SPAN)])
			.range([height, 0])
	);
	/** Each carol played so far, as the stretch of the x axis it spans. */
	const bands = $derived(
		melodies.slice(0, melodyAt(starts, at) + 1).map((melody, index) => ({
			title: melody.title,
			from: x(starts[index]),
			to: x(Math.min(starts[index + 1], at))
		}))
	);
	/** The carol whose band the pointer is over. */
	let hovered = $state<number | null>(null);
	const tip = $derived(hovered === null ? undefined : bands[hovered]);

	const ticks = $derived(y.ticks(4));

	/**
	 * A line's steps up to the position: level until a note sounds, then straight up, with steps
	 * less than a pixel apart drawn as one. The newest step rises only as far as the line's head.
	 */
	function trace(sounds: number[], count: number, head: number): string {
		const points = [`0,${y(0)}`];
		let level = 0;
		let last = -Infinity;
		for (let index = 0; index < count; index++) {
			const left = x(sounds[index]);
			const newest = index === count - 1;
			if (left - last < 1 && !newest) continue;
			const top = newest ? head : index + 1;
			points.push(`${left},${y(level)}`, `${left},${y(top)}`);
			level = top;
			last = left;
		}
		points.push(`${x(at)},${y(level)}`);
		return points.join(" ");
	}
</script>

<figure class="race">
	<figcaption class="title">
		<span class="name">{title}</span>
	</figcaption>

	<div
		class="plot"
		bind:this={plot}
		bind:clientWidth={width}
		bind:clientHeight={height}
	>
		<svg {width} {height} aria-hidden="true">
			{#each bands as band, index (band.title)}
				<rect
					class="band"
					class:hovered={index === hovered}
					role="presentation"
					x={band.from}
					width={band.to - band.from}
					{height}
					onpointerenter={() => (hovered = index)}
					onpointerleave={() => (hovered = null)}
				/>
				{#if index > 0}
					<line class="divider" x1={band.from} x2={band.from} y2={height} />
				{/if}
			{/each}
			{#each ticks as tick (tick)}
				<g transform="translate(0, {y(tick)})">
					<line class="grid" x2={width} />
					<text class="tick" dx="-0.75em">{tick}</text>
				</g>
			{/each}
			{#each drawn as line (line.number)}
				<g class:latest={line.number === latest} data-note={line.number}>
					<polyline
						class="line"
						points={trace(line.sounds, line.count, line.head)}
					/>
					{#if labelled.has(line.number)}
						<text class="label" x={x(at)} y={y(line.head)} dx="0.5em">
							{line.number}
						</text>
					{/if}
				</g>
			{/each}
		</svg>
		{#if tip}
			<span class="tip" style:--tip-x={(tip.from + tip.to) / 2}>
				{tip.title}
			</span>
		{/if}
	</div>

	<ol class="counts">
		{#each lines as line, index (line.number)}
			<li>{line.number}: {counts[index]} notes</li>
		{/each}
	</ol>

	<MelodyTrack {melodies} {speed} bind:at skippable timeline>
		<SpeedButton speeds={[1, 2, 4, 8]} bind:speed />
	</MelodyTrack>
</figure>

<style>
	.race {
		margin: var(--picker-margin) 0;
	}

	.title {
		margin-bottom: var(--tally-title-margin);
		font-size: var(--tally-title-font-size);
	}

	/* Bordered like CarolTally's title. */
	.name {
		display: inline-block;
		padding: var(--toggle-padding);
		border: var(--toggle-border) solid var(--toggle-border-color);
		border-radius: var(--toggle-radius);
		color: var(--ink);
	}

	/* The lines' area; the axis counts and line numbers overflow into the room either side. */
	.plot {
		position: relative;
		height: var(--race-height);
		margin: 0 var(--race-label-room) 0 var(--race-axis-room);
	}

	svg {
		display: block;
		overflow: visible;
	}

	/* Only the carol bands take the pointer, so hovering a line still shows its carol. */
	svg :not(.band) {
		pointer-events: none;
	}

	.band {
		fill: transparent;
		transition: fill var(--toggle-duration);
	}

	.band.hovered {
		fill: var(--race-band-hover-color);
	}

	.divider {
		stroke: var(--divider-color);
		stroke-dasharray: var(--divider-dash);
	}

	/* The hovered carol's name, centred over its band at the top of the chart. */
	.tip {
		position: absolute;
		top: 0;
		left: calc(var(--tip-x) * 1px);
		padding: var(--split-tip-padding);
		border-radius: var(--split-cell-radius);
		background: var(--ink);
		color: var(--surface);
		font-size: var(--race-font-size);
		white-space: nowrap;
		pointer-events: none;
		translate: -50% 0;
	}

	.grid {
		stroke: var(--race-grid-color);
	}

	text {
		dominant-baseline: middle;
		font-size: var(--race-font-size);
		font-variant-numeric: tabular-nums;
	}

	.tick {
		fill: var(--number-color);
		text-anchor: end;
	}

	.line {
		fill: none;
		stroke: var(--note);
		stroke-width: var(--race-line-width);
		stroke-linejoin: round;
		transition: stroke-width var(--toggle-duration);
	}

	.label {
		fill: var(--note);
	}

	.latest .line {
		stroke-width: var(--race-latest-width);
	}

	.latest .label {
		font-weight: bold;
	}

	/* The counts for screen readers, in place of the drawing. */
	.counts {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
</style>
