import * as Tone from "tone";
import { swingDelay } from "./swing";
import { groupTakes, nextTake, type SampleFiles } from "./takes";
import { melodyAt, melodyStarts } from "./timeline";

export const INSTRUMENT_KINDS = ["bell", "whistle", "xylophone"] as const;
export type InstrumentKind = (typeof INSTRUMENT_KINDS)[number];

/** Struck instruments ring out after the strike; blown ones sound only while the note lasts. */
export type Envelope = "struck" | "blown";

/**
 * Recordings in numbered take folders, named by the MIDI note they sound; credited in
 * `src/samples/CREDITS.md`.
 * `volume` is in decibels: the whistle has no strike transient, so it is lifted to sound as loud.
 */
const VOICES: Record<
	InstrumentKind,
	{ files: SampleFiles; envelope: Envelope; volume: number }
> = {
	bell: {
		files: import.meta.glob("./samples/bell/*/*.mp3", {
			query: "?url",
			import: "default",
			eager: true
		}),
		envelope: "struck",
		volume: 0
	},
	whistle: {
		files: import.meta.glob("./samples/whistle/*/*.mp3", {
			query: "?url",
			import: "default",
			eager: true
		}),
		envelope: "blown",
		volume: 3
	},
	xylophone: {
		files: import.meta.glob("./samples/xylophone/*/*.mp3", {
			query: "?url",
			import: "default",
			eager: true
		}),
		envelope: "struck",
		volume: 0
	}
};

export function envelope(kind: InstrumentKind): Envelope {
	return VOICES[kind].envelope;
}

/** Cracker instruments sound two octaves above the written melody. */
const OCTAVE_SHIFT = 24;

/** One sampler per take of each instrument; each note plays a random take. */
const samplers = new Map<InstrumentKind, Tone.Sampler[]>();
/** The take each instrument last played, so the next note plays a different one. */
const lastTakes = new Map<InstrumentKind, number>();

/** One melody of a run played back to back: a MIDI note or rest per slot, ♩ per minute and whether it swings. */
export interface Segment {
	slots: (number | null)[];
	tempo: number;
	swing: boolean;
}

interface SlotEvent {
	time: string;
	midi: number | null;
	/** The slot on the joined run. */
	slot: number;
	/** How late the slot sounds, in slots. */
	delay: number;
}

let part: Tone.Part<SlotEvent> | undefined;

/** The run playing and where each of its segments starts, in slots, then its length. */
let run: { segments: Segment[]; starts: number[] } | undefined;

/** The instrument the melody plays on; `setKind` swaps it without stopping playback. */
let voice: { kind: InstrumentKind; takes: Tone.Sampler[] } | undefined;
/** The kind last asked for, so an earlier, slower load does not win. */
let wantedKind: InstrumentKind | undefined;

/** Playback tempo in quarter notes per minute. */
export const DEFAULT_TEMPO = 100;

/** Multiplies every segment's tempo. */
let speed = 1;
let transpose = 0;
/** Audio time the last start, resume or paused seek takes effect, a look-ahead after the call. */
let settledAt = 0;

function createTakes(kind: InstrumentKind): Tone.Sampler[] {
	return groupTakes(VOICES[kind].files).map((urls) =>
		new Tone.Sampler({ urls, volume: VOICES[kind].volume }).toDestination()
	);
}

/** The instrument's take samplers, created on first use, which starts loading their recordings. */
function takesFor(kind: InstrumentKind): Tone.Sampler[] {
	const takes = samplers.get(kind) ?? createTakes(kind);
	samplers.set(kind, takes);
	return takes;
}

/** Starts loading every instrument's recordings, so the first note need not wait for them. */
export function preload(): void {
	for (const kind of INSTRUMENT_KINDS) takesFor(kind);
}

/** Starts audio and waits for the instrument's recordings to load. */
async function getTakes(kind: InstrumentKind): Promise<Tone.Sampler[]> {
	await Tone.start();
	const takes = takesFor(kind);
	await Tone.loaded();
	return takes;
}

function frequency(midi: number): number {
	return Tone.Frequency(midi + OCTAVE_SHIFT + transpose, "midi").toFrequency();
}

/** Sounds the note on a random take, never the one this instrument played last. */
function sound(
	kind: InstrumentKind,
	takes: Tone.Sampler[],
	midi: number,
	duration: Tone.Unit.Time,
	time?: Tone.Unit.Time
): void {
	const take = nextTake(takes.length, lastTakes.get(kind));
	lastTakes.set(kind, take);
	const sampler = takes[take];
	if (VOICES[kind].envelope === "struck")
		sampler.triggerAttack(frequency(midi), time);
	else sampler.triggerAttackRelease(frequency(midi), duration, time);
}

/** The tempo the run plays at a slot, in ♩ per minute. */
function bpmAt(
	current: { segments: Segment[]; starts: number[] },
	slot: number
): number {
	return current.segments[melodyAt(current.starts, slot)].tempo * speed;
}

/** Multiplies every segment's tempo, taking effect immediately if a run is playing. */
export function setSpeed(multiplier: number): void {
	speed = multiplier;
	if (!run) return;
	const transport = Tone.getTransport();
	const slot = transport.getTicksAtTime(Tone.now()) / ticksPerSlot();
	transport.bpm.value = bpmAt(run, slot);
}

/** Shifts all playback by this many semitones, from the next note sounded. */
export function setTranspose(semitones: number): void {
	transpose = semitones;
}

export async function preview(
	midi: number,
	kind: InstrumentKind = "bell"
): Promise<void> {
	sound(kind, await getTakes(kind), midi, "8n");
}

function releaseAll(takes: Tone.Sampler[]): void {
	for (const sampler of takes) sampler.releaseAll();
}

/** Stops the transport and drops the melody, leaving notes already struck to ring out. */
function halt(): void {
	const transport = Tone.getTransport();
	transport.stop();
	transport.cancel();
	Tone.getDraw().cancel();
	part?.dispose();
	part = undefined;
	run = undefined;
}

export function stop(): void {
	halt();
	for (const takes of samplers.values()) releaseAll(takes);
}

/** Position of a 16th-note slot, in ticks, so it follows tempo changes. */
function slotTime(slot: number): string {
	return `${slot * ticksPerSlot()}i`;
}

/** Transport ticks in one 16th-note slot. */
function ticksPerSlot(): number {
	return Tone.getTransport().PPQ / 4;
}

/** Every slot of the run, at its place on the joined run, odd slots of swung segments sounding late. */
function slotEvents(segments: Segment[], starts: number[]): SlotEvent[] {
	return segments.flatMap((segment, index) =>
		segment.slots.map((midi, local) => ({
			time: slotTime(starts[index] + local),
			midi,
			slot: starts[index] + local,
			delay: swingDelay(local, segment.swing)
		}))
	);
}

/** Seconds one slot lasts at an audio time. */
function slotSeconds(time: number): number {
	return 60 / Tone.getTransport().bpm.getValueAtTime(time) / 4;
}

/**
 * Plays the segments back to back as one run on the instrument, from slot `from` of the joined
 * run, without a break between segments: one 16th-note slot per entry, null entries rests, each
 * segment at its own tempo times the speed. A swung segment sounds each odd slot late. Calls
 * onSlot with each slot's place on the joined run as it sounds, in sync with the audio.
 */
export async function play(
	segments: Segment[],
	kind: InstrumentKind,
	onSlot: (slot: number) => void,
	onEnd: () => void,
	from = 0
): Promise<void> {
	await setKind(kind);
	stop();
	const current = { segments, starts: melodyStarts(segments) };
	run = current;
	const transport = Tone.getTransport();
	transport.bpm.value = bpmAt(current, from);
	part = new Tone.Part<SlotEvent>(
		(time, event) => {
			const at = time + event.delay * slotSeconds(time);
			if (voice && event.midi !== null)
				sound(voice.kind, voice.takes, event.midi, "16n", at);
			Tone.getDraw().schedule(() => onSlot(event.slot), at);
		},
		slotEvents(segments, current.starts)
	).start(0);
	/* Fires a look-ahead early, so each segment's tempo takes hold exactly as it starts. */
	segments.forEach((segment, index) => {
		transport.schedule((time) => {
			transport.bpm.setValueAtTime(segment.tempo * speed, time);
		}, slotTime(current.starts[index]));
	});
	/* Fires a look-ahead early; the end waits for the audio, as onSlot does, and the last note rings on. */
	transport.scheduleOnce((time) => {
		Tone.getDraw().schedule(() => {
			halt();
			onEnd();
		}, time);
	}, slotTime(current.starts[segments.length]));
	settledAt = Tone.now();
	/* Tone reads ticks notation as whole numbers only; "224.64i" would be taken as seconds. */
	transport.start(settledAt, `${Math.round(from * ticksPerSlot())}i`);
}

/** Plays the melody on this instrument from the next note, once its recordings load. */
export async function setKind(kind: InstrumentKind): Promise<void> {
	wantedKind = kind;
	const takes = await getTakes(kind);
	if (wantedKind !== kind) return;
	if (voice) releaseAll(voice.takes);
	voice = { kind, takes };
}

/**
 * Holds playback a look-ahead after the call, once the notes already scheduled have sounded;
 * `position` keeps moving until then. `resume` carries on from the same slot.
 */
export function pause(): void {
	Tone.getTransport().pause();
}

export function resume(): void {
	settledAt = Tone.now();
	Tone.getTransport().start(settledAt);
}

/** Moves a playing or paused run to a slot of the joined run, at that segment's tempo. */
export function seek(slot: number): void {
	const transport = Tone.getTransport();
	transport.ticks = slot * ticksPerSlot();
	if (run) transport.bpm.value = bpmAt(run, slot);
	if (transport.state === "paused") settledAt = Tone.now();
}

/**
 * The playing position in 16th slots of the joined run, read at audio time so it lines up with onSlot. Until a
 * start or paused seek takes effect, it is the position it moves to, not the one held before.
 */
export function position(): number {
	const time = Math.max(Tone.immediate(), settledAt);
	return Tone.getTransport().getTicksAtTime(time) / ticksPerSlot();
}
