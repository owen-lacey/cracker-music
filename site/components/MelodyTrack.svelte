<script module lang="ts">
	/** The track that last started the shared player; any other track stops following it. */
	const player = $state<{ owner: symbol | null }>({ owner: null });
</script>

<script lang="ts">
	import { Pause, Play, RotateCcw, SkipForward } from "@lucide/svelte";
	import { onDestroy, untrack, type Snippet } from "svelte";
	import { midiFor } from "../../src/pitch";
	import {
		pause,
		play,
		position,
		resume,
		seek,
		setKind,
		setSpeed,
		stop
	} from "../../src/player";
	import { swingDelay } from "../../src/swing";
	import { melodyAt, melodyStarts, type Melody } from "../../src/timeline";
	import { noteLabel, noteNumber } from "../instruments";
	import { selection } from "../selection.svelte";

	interface Props {
		/** Played back to back as one run; the track scrolls through them as one strip. */
		melodies: Melody[];
		/** Multiplies each melody's tempo; a change takes effect straight away while playing. */
		speed?: number;
		/** Playing position in 16th slots across the joined melodies; the track slides so this slot sits on the playhead. */
		at?: number;
		/** Called with each note's slot across the joined melodies as it sounds. */
		onslot?: (slot: number) => void;
		/**
		 * Whether to show a skip control: to the next melody's start, playing on if playing; from
		 * the last melody, it stops playback and moves to the end.
		 */
		skippable?: boolean;
		/** Whether to show a slider across every melody, for moving a long way at once. */
		timeline?: boolean;
		/** Extra controls, placed after play, replay and skip. */
		children?: Snippet;
	}

	let {
		melodies,
		speed = 1,
		at = $bindable(0),
		onslot,
		skippable = false,
		timeline = false,
		children
	}: Props = $props();

	type Status = "idle" | "loading" | "playing" | "paused";

	/** 16th slots in a beat. */
	const BEAT = 4;

	const self = Symbol("track");
	const starts = $derived(melodyStarts(melodies));
	const total = $derived(starts[melodies.length]);
	/** The melodies as the player plays them. */
	const segments = $derived(
		melodies.map((melody) => ({
			slots: melody.slots.map((slot) => (slot ? midiFor(slot) : null)),
			tempo: melody.tempo,
			swing: melody.swing
		}))
	);
	/** Every slot across the joined melodies. */
	const joined = $derived(melodies.flatMap((melody) => melody.slots));
	/** The melody holding the position, which names the track. */
	const current = $derived(melodyAt(starts, at));
	const shown = $derived<Melody | undefined>(melodies[current]);
	/** The melodies either side of the current one: one melody is wider than the track, so the rest stay out of view. */
	const nearby = $derived(
		melodies
			.map((melody, index) => ({ melody, index }))
			.slice(Math.max(current - 1, 0), current + 2)
	);
	/** The nearby notes, each at its slot on the joined melodies. */
	const notes = $derived(
		nearby.flatMap(({ melody, index }) =>
			melody.slots.flatMap((slot, local) =>
				slot
					? [
							{
								slot: starts[index] + local,
								delay: swingDelay(local, melody.swing),
								label: noteLabel(slot),
								number: noteNumber(slot)
							}
						]
					: []
			)
		)
	);
	/** Where each nearby melody after the first begins, in slots: half a slot before its first slot, clear of its notes. */
	const dividers = $derived(
		nearby
			.filter(({ index }) => index > 0)
			.map(({ index }) => starts[index] - 0.5)
	);

	let status = $state<Status>("idle");
	/** The slot sounding, across the joined melodies. */
	let sounding = $state<number | null>(null);
	/** Playback held while the position is moved by hand, and whether to play on when let go. */
	let held = $state<{ resume: boolean } | null>(null);
	/** A drag on the track in progress: where it started. */
	let drag = $state<{ x: number; from: number; slot: number } | null>(null);

	function onSlot(slot: number) {
		if (joined[slot] === null) return;
		sounding = slot;
		onslot?.(slot);
	}

	/* The track stays at the end; the last followed frame falls just short, so settle on it exactly. */
	function end() {
		at = total;
		status = "idle";
		sounding = null;
	}

	const last = $derived(current >= melodies.length - 1);

	function skip() {
		if (last) {
			if (player.owner === self && status !== "idle") stop();
			end();
			return;
		}
		hold();
		moveTo(starts[current + 1]);
		letGo();
	}

	async function start(from: number) {
		status = "loading";
		player.owner = self;
		sounding = null;
		setSpeed(speed);
		await play(segments, selection.kind, onSlot, end, from);
		/* Another track may have taken the player while the instrument loaded. */
		if (player.owner === self) status = "playing";
	}

	function toggle() {
		if (status === "playing") {
			pause();
			status = "paused";
		} else if (status === "paused") {
			resume();
			status = "playing";
		} else void start(at >= total ? 0 : at);
	}

	/** Width of one slot in px; `--track-slot` is registered as a length so it resolves. */
	function slotWidth(track: HTMLElement): number {
		return parseFloat(getComputedStyle(track).getPropertyValue("--track-slot"));
	}

	/** Holds playback while the position is moved by hand. */
	function hold() {
		if (held) return;
		held = { resume: status === "playing" };
		if (held.resume) pause();
	}

	function letGo() {
		if (!held) return;
		if (status === "playing" || status === "paused") {
			seek(at);
			if (held.resume) resume();
		}
		held = null;
	}

	function grab(event: PointerEvent) {
		const track = event.currentTarget as HTMLElement;
		track.setPointerCapture(event.pointerId);
		drag = { x: event.clientX, from: at, slot: slotWidth(track) };
		hold();
	}

	/** Moves the track; a playing or paused run carries on from there once let go. */
	function moveTo(slot: number) {
		at = clamp(slot);
		sounding = null;
	}

	function clamp(slot: number): number {
		return Math.min(Math.max(slot, 0), total);
	}

	function scrub(event: PointerEvent) {
		if (!drag) return;
		moveTo(drag.from - (event.clientX - drag.x) / drag.slot);
	}

	function release() {
		if (!drag) return;
		drag = null;
		letGo();
	}

	function slide(event: Event) {
		hold();
		moveTo(Number((event.currentTarget as HTMLInputElement).value));
	}

	/**
	 * The arrow keys scrub a beat at a time. While playing, the track follows the audio to the new
	 * spot, since notes already scheduled for the next moment still sound first.
	 */
	function nudge(event: KeyboardEvent) {
		const step = { ArrowLeft: -BEAT, ArrowRight: BEAT }[event.key];
		if (step === undefined) return;
		event.preventDefault();
		const to = clamp(at + step);
		if (status === "playing") {
			sounding = null;
			seek(to);
			return;
		}
		moveTo(to);
		if (status === "paused") seek(to);
	}

	/* Follows while paused too: the run plays on for a moment after a pause. */
	$effect(() => {
		if ((status !== "playing" && status !== "paused") || held) return;
		let frame = requestAnimationFrame(function follow() {
			at = position();
			frame = requestAnimationFrame(follow);
		});
		return () => cancelAnimationFrame(frame);
	});

	/* Another track took the player: stop following it and stay where this one was. */
	$effect(() => {
		if (player.owner === self) return;
		untrack(() => {
			status = "idle";
			sounding = null;
		});
	});

	$effect(() => {
		const multiplier = speed;
		untrack(() => {
			if (status !== "idle") setSpeed(multiplier);
		});
	});

	/* A new kind carries on from the same spot, sounding as the new instrument. */
	$effect(() => {
		const kind = selection.kind;
		untrack(() => {
			if (status !== "idle") void setKind(kind);
		});
	});

	onDestroy(() => {
		if (player.owner === self) stop();
	});
</script>

<div class="row">
	<div class="controls">
		<button
			aria-label={status === "playing" ? "Pause" : "Play"}
			disabled={status === "loading" || total === 0}
			onclick={toggle}
		>
			{#if status === "playing"}
				<Pause class="solid" />
			{:else}
				<Play class="solid" />
			{/if}
		</button>
		<button
			aria-label="Replay"
			disabled={status === "idle" || status === "loading"}
			onclick={() => start(0)}
		>
			<RotateCcw />
		</button>
		{#if skippable}
			<button
				aria-label={last ? "Skip to end" : "Skip to next"}
				disabled={at >= total || status === "loading"}
				onclick={skip}
			>
				<SkipForward class="solid" />
			</button>
		{/if}
		{@render children?.()}
	</div>

	<div
		class="track"
		class:dragging={drag}
		style:--position={at}
		role="slider"
		tabindex="0"
		aria-label="{shown?.title ?? 'Melody'} position"
		aria-valuemin={0}
		aria-valuemax={total}
		aria-valuenow={Math.round(at)}
		onpointerdown={grab}
		onpointermove={scrub}
		onpointerup={release}
		onpointercancel={release}
		onkeydown={nudge}
	>
		<div class="strip">
			{#each dividers as divider (divider)}
				<svg class="divider" style:--index={divider} aria-hidden="true">
					<line x1="50%" x2="50%" y2="100%" />
				</svg>
			{/each}
			<ol class="notes">
				{#each notes as note (note.slot)}
					<li
						style:--index={note.slot}
						style:--delay={note.delay}
						data-note={note.number}
						class:sounding={note.slot === sounding}
						class:past={note.slot !== sounding && note.slot + 1 <= at}
					>
						{note.label}
					</li>
				{/each}
			</ol>
		</div>
	</div>
</div>

{#if timeline}
	<input
		class="timeline"
		type="range"
		min={0}
		max={total}
		step="any"
		value={at}
		aria-label="Position across every melody"
		onpointerdown={hold}
		oninput={slide}
		onchange={letGo}
		onpointerup={letGo}
		onpointercancel={letGo}
	/>
{/if}

<style>
	.row {
		display: flex;
		align-items: center;
		gap: var(--toggle-gap);
		margin-top: var(--track-margin);
	}

	.track {
		position: relative;
		flex: 1;
		height: var(--track-height);
		overflow: hidden;
		cursor: grab;
		touch-action: pan-y;
		user-select: none;
		mask-image: linear-gradient(
			to right,
			transparent,
			black var(--track-fade),
			black calc(100% - var(--track-fade)),
			transparent
		);
	}

	.track.dragging {
		cursor: grabbing;
	}

	.track:focus-visible {
		outline: 2px solid var(--focus-color);
		outline-offset: 4px;
		border-radius: 4px;
	}

	/* The playhead: a note sounds as its centre crosses this line. */
	.track::before {
		content: "";
		position: absolute;
		inset: 0 auto;
		left: var(--track-playhead);
		width: var(--track-line);
		translate: -50% 0;
		background: var(--track-line-color);
	}

	/* The joined melodies, slid so the position sits on the playhead. */
	.strip {
		position: absolute;
		inset: 0 auto;
		left: var(--track-playhead);
		translate: calc(var(--position) * var(--track-slot) * -1) 0;
	}

	.notes {
		margin: 0;
		padding: 0;
		list-style: none;
	}

	/* Where one melody ends and the next begins, dashed like the race chart's divider. */
	.divider {
		position: absolute;
		top: 0;
		left: calc(var(--index) * var(--track-slot));
		width: var(--track-line);
		height: 100%;
		overflow: visible;
		translate: -50% 0;
		stroke: var(--divider-color);
		stroke-dasharray: var(--divider-dash);
	}

	.notes li {
		position: absolute;
		top: 50%;
		left: calc((var(--index) + var(--delay)) * var(--track-slot));
		translate: -50% -50%;
		color: var(--ink);
		font-size: var(--track-font-size);
		font-variant-numeric: tabular-nums;
	}

	/* A note off the instruments has no `data-note`, so it stays in ink as it sounds. */
	.notes .sounding[data-note] {
		color: var(--note);
	}

	.notes .past {
		opacity: var(--track-past-opacity);
	}

	/* Full width under the track, in the ink colour rather than the browser's accent. */
	.timeline {
		display: block;
		width: 100%;
		margin: var(--timeline-margin) 0 0;
		accent-color: var(--ink);
	}

	.timeline:focus-visible {
		outline: 2px solid var(--focus-color);
		outline-offset: 4px;
	}

	.controls {
		display: flex;
		align-items: center;
		gap: var(--toggle-gap);
	}

	button {
		display: flex;
		padding: 0;
		border: 0;
		background: none;
		color: var(--toggle-color);
		cursor: pointer;
	}

	button:hover:enabled {
		color: var(--ink);
	}

	button:disabled {
		opacity: var(--track-past-opacity);
		cursor: default;
	}

	button:focus-visible {
		outline: 2px solid var(--focus-color);
		outline-offset: 4px;
		border-radius: 4px;
	}

	button :global(svg) {
		width: var(--control-size);
		height: var(--control-size);
		stroke-width: var(--control-stroke);
	}

	/* Lucide icons are outlines; play and pause are closed shapes, so they fill solid. */
	button :global(svg.solid) {
		fill: currentColor;
	}
</style>
