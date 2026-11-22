import { isSwung } from "../src/carols";
import { formatSlot, parseMelody } from "../src/melody";
import { swingDelay } from "../src/swing";
import { fold } from "../src/usage";
import { whistleOf, type Whistle } from "../src/whistles";
import { sheetFor } from "./sheets";
import type { Slug } from "./slugs";
import type { Melody } from "../src/timeline";

/** A note of a melody: the whistle that plays it and the slot position it sounds at. */
export interface WhistleNote {
	sounds: number;
	whistle: Whistle;
}

/** The carol with notes outside the whistles' octave moved into it, so it plays and counts as the whistles would. */
export function whistleMelody(slug: Slug): Melody {
	const sheet = sheetFor(slug);
	return {
		title: sheet.title,
		slots: parseMelody(sheet.melody).map(
			(slot) => slot && fold(slot, { octaves: true, accidentals: false })
		),
		tempo: sheet.tempo,
		swing: isSwung(slug)
	};
}

/** Every note of a whistle melody in order; throws on a note no whistle plays. */
export function whistleNotes(melody: Melody): WhistleNote[] {
	return melody.slots.flatMap((slot, index) => {
		if (slot === null) return [];
		const whistle = whistleOf(slot);
		if (whistle === null)
			throw new Error(
				`${melody.title} has ${formatSlot(slot)}, off the whistles`
			);
		return [{ sounds: index + swingDelay(index, melody.swing), whistle }];
	});
}
