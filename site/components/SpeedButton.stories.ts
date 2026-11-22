import type { Meta, StoryObj } from "@storybook/svelte-vite";
import SpeedButton from "./SpeedButton.svelte";

const meta = {
	title: "SpeedButton",
	component: SpeedButton
} satisfies Meta<typeof SpeedButton>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Double: Story = {
	args: { speeds: [1, 2], speed: 1 }
};

export const Compounding: Story = {
	args: { speeds: [1, 2, 4, 8], speed: 1 }
};
