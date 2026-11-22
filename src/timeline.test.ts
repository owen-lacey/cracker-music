import { describe, expect, it } from "vitest";
import { parseMelody } from "./melody";
import { melodyAt, melodyStarts, withRest, type Melody } from "./timeline";

const melody = (length: number): Melody => ({
	title: `${length}`,
	slots: Array.from({ length }, () => null),
	tempo: 100,
	swing: false
});

describe("withRest", () => {
	it("adds rest slots after the melody, keeping the rest of it", () => {
		const played: Melody = { ...melody(2), slots: parseMelody("1 ") };
		expect(withRest(played, 3)).toEqual({
			...played,
			slots: [...played.slots, null, null, null]
		});
	});
});

describe("melodyStarts", () => {
	it("lists each melody's first slot, then the total length", () => {
		expect(melodyStarts([melody(4), melody(6), melody(2)])).toEqual([
			0, 4, 10, 12
		]);
	});
});

describe("melodyAt", () => {
	const joined = melodyStarts([melody(4), melody(6), melody(2)]);

	it("finds the melody holding a slot", () => {
		expect(melodyAt(joined, 0)).toBe(0);
		expect(melodyAt(joined, 3.9)).toBe(0);
		expect(melodyAt(joined, 4)).toBe(1);
		expect(melodyAt(joined, 11)).toBe(2);
	});

	it("gives the very end to the last melody", () => {
		expect(melodyAt(joined, 12)).toBe(2);
	});

	it("gives a position before the start to the first melody", () => {
		expect(melodyAt(joined, -1)).toBe(0);
	});
});
