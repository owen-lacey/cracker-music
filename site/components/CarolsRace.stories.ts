import type { Meta, StoryObj } from "@storybook/svelte-vite";
import CarolsRace from "./CarolsRace.svelte";

const meta = {
	title: "CarolsRace",
	component: CarolsRace
} satisfies Meta<typeof CarolsRace>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
