import { describe, expect, it } from "vitest";
import { carols } from "../src/carols";
import { WHISTLES, whistleLoads } from "../src/whistles";
import { whistleMelody, whistleNotes } from "./notes";
import { sheetFor, slugFor } from "./sheets";

describe("whistleNotes", () => {
	it.each(carols.map((carol) => carol.slug))(
		"%s counts each whistle as whistleLoads does",
		(slug) => {
			const notes = whistleNotes(whistleMelody(slugFor(slug)));
			const loads = whistleLoads([sheetFor(slugFor(slug)).melody]);
			for (const whistle of WHISTLES)
				expect(notes.filter((note) => note.whistle === whistle).length).toBe(
					loads[whistle]
				);
		}
	);

	it("sounds odd slots a third of a slot late in a swung carol", () => {
		const melody = whistleMelody(slugFor("rudolph-the-red-nosed-reindeer"));
		const odd = melody.slots.findIndex(
			(slot, index) => slot !== null && index % 2 === 1
		);
		const note = whistleNotes(melody).find(
			(note) => Math.floor(note.sounds) === odd
		);
		expect(note?.sounds).toBeCloseTo(odd + 1 / 3);
	});
});
