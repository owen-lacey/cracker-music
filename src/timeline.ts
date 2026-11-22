import type { Slot } from "./melody";

/** One melody on a track: its title, one entry per 16th slot, ♩ per minute and whether it swings. */
export interface Melody {
	title: string;
	slots: Slot[];
	tempo: number;
	swing: boolean;
}

/** The melody followed by `slots` of rest, so the next melody played after it waits that long. */
export function withRest(melody: Melody, slots: number): Melody {
	return {
		...melody,
		slots: [...melody.slots, ...Array.from({ length: slots }, () => null)]
	};
}

/** Where each melody starts when the melodies play back to back, in slots, then the total length. */
export function melodyStarts(melodies: { slots: unknown[] }[]): number[] {
	const result = [0];
	for (const melody of melodies)
		result.push(result[result.length - 1] + melody.slots.length);
	return result;
}

/** The index of the melody holding slot `at` of the joined melodies; the very end belongs to the last. */
export function melodyAt(starts: number[], at: number): number {
	const last = starts.length - 2;
	const next = starts.findIndex((start) => start > at);
	return next === -1 ? last : Math.min(Math.max(next - 1, 0), last);
}
