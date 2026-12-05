import type { Meta, StoryObj } from "@storybook/svelte-vite";
import NoteNumber from "./NoteNumber.svelte";

const meta = {
	title: "NoteNumber",
	component: NoteNumber
} satisfies Meta<typeof NoteNumber>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
	args: { number: 3 }
};
