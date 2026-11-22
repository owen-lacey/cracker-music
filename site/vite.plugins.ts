import svg from "@poppanator/sveltekit-svg";
import { svelte } from "@sveltejs/vite-plugin-svelte";
import { readdirSync, readFileSync } from "node:fs";
import type { Plugin } from "vite";

const INSTRUMENTS = new URL("./assets/instruments/", import.meta.url);

/** The largest value of a root `<svg>` attribute (`width` or `height`) across every instrument artwork. */
function largest(attribute: "width" | "height"): number {
	const pattern = new RegExp(`<svg[^>]*\\s${attribute}="([\\d.]+)"`);
	const values = readdirSync(INSTRUMENTS)
		.filter((file) => file.endsWith(".svg"))
		.map((file) => {
			const source = readFileSync(new URL(file, INSTRUMENTS), "utf8");
			const value = pattern.exec(source)?.[1];
			if (value === undefined) throw new Error(`No ${attribute} on ${file}`);
			return Number(value);
		});
	return Math.max(...values);
}

/** Defines `__ARTWORK_WIDTH__` and `__ARTWORK_HEIGHT__`: the widest and tallest instrument artwork's size. */
function artworkSize(): Plugin {
	return {
		name: "artwork-size",
		config: () => ({
			define: {
				__ARTWORK_WIDTH__: JSON.stringify(largest("width")),
				__ARTWORK_HEIGHT__: JSON.stringify(largest("height"))
			}
		})
	};
}

/** Vite plugins shared by the blog build and Storybook. SVGs are inlined verbatim so their geometry stays measurable. */
export const plugins = [svelte(), svg({ svgoOptions: false }), artworkSize()];
