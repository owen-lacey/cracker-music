import type { Meta, StoryObj } from "@storybook/svelte-vite";
import jingleBells from "../../data/carols/jingle-bells.json";
import rudolph from "../../data/carols/rudolph-the-red-nosed-reindeer.json";
import { parseMelody } from "../../src/melody";
import type { Melody } from "../../src/timeline";
import MelodyTrack from "./MelodyTrack.svelte";

const meta = {
	title: "MelodyTrack",
	component: MelodyTrack
} satisfies Meta<typeof MelodyTrack>;

export default meta;

type Story = StoryObj<typeof meta>;

const JINGLE_BELLS: Melody = {
	title: jingleBells.title,
	slots: parseMelody(jingleBells.melody),
	tempo: 50,
	swing: false
};

const RUDOLPH: Melody = {
	title: rudolph.title,
	slots: parseMelody(rudolph.melody),
	tempo: 50,
	swing: true
};

export const JingleBells: Story = {
	args: { melodies: [JINGLE_BELLS] }
};

export const Rudolph: Story = {
	args: { melodies: [RUDOLPH] }
};

/** Plays Jingle Bells straight into Rudolph, with a slider across both. */
export const BackToBack: Story = {
	args: { melodies: [JINGLE_BELLS, RUDOLPH], timeline: true }
};
