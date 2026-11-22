# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Purpose

Analysis repo measuring how often specific notes and scale degrees occur across famous Christmas carols. The owner transcribes each carol by hand; the code tallies note and scale-degree frequency across the collection.

## Tooling

- Postlab is a local dev dependency, with its own Claude skill. Load that skill before any Postlab work and do not rely on memorised Postlab APIs.

## Layout

- `site/`: the blog post. Svelte 5 + Vite, TypeScript, plain scoped CSS.
- `transcriber/`: the React transcription prototype. It is not part of the blog post.
- `src/`: shared domain logic (carols, melody, pitch, timeline, usage, whistles) and Tone.js playback (`player`, which plays melodies back to back as one gapless run) used by `site/`, `transcriber/` and `analysis/`.
- `src/samples/<kind>/<take>/<midi>.mp3`: recordings per instrument kind in numbered take folders; every take records the same notes, and each note sounded plays a random take (`src/takes.ts`), one `Tone.Sampler` per take. All are CC0, so the post needs no credits; `src/samples/CREDITS.md` lists every file's source and how it was edited.
- `site/components/`: blog components, each with a `*.stories.ts` for Storybook. Vite plugins shared by the blog and Storybook live in `site/vite.plugins.ts`; SVGs import inline as components via `?component`.
- `analysis/`: scripts run by post-lab code cells.
- `scripts/slugs.ts`: writes the `Slug` type (every `data/carols/<slug>.json`) to `site/slugs.ts`, which is gitignored.

## Blog components

- Components that show one carol (`CarolTrack`, `CarolTally`) take the carol's `slug`, typed as `Slug`, and are placed in the post directly; never wrap them in a per-carol component.

## Stack

pnpm, Vite, TypeScript, ESLint (complexity ≤ 10), Vitest, Storybook. Blog: Svelte, `@poppanator/sveltekit-svg`. Transcriber: React, Tailwind, `tonal` (degree → pitch), `tone` (playback).

## Commands

- `pnpm dev`: blog post dev server
- `pnpm build`: type-check with `svelte-check`, then build the blog post to `dist/`
- `pnpm dev:transcriber`: transcription tool; a Vite middleware in `transcriber/vite.config.ts` reads/writes `data/carols/`
- `pnpm storybook`: Storybook on port 6006 for `site/` components; `pnpm build-storybook` builds it to `storybook-static/`
- `pnpm test`: unit tests
- `pnpm slugs`: regenerate `site/slugs.ts`; `dev`, `build`, `storybook`, `build-storybook` and `lint` run it first
- `pnpm format`: Prettier (with `prettier-plugin-svelte`) over the repo; `data/` and `.post-lab/` are ignored
- `pnpm lint`: `prettier --check`, ESLint (including `svelte/valid-compile`), `tsc --noEmit` and `svelte-check`

## Transcription data

- `data/carols.json` is the single list of carols in the post: `title`, `tune?`, `included`, `mode`, `swing`. Code reads it through `carols` in `src/carols.ts`, which leaves out rows where `included` is false; the post-lab cell `c4r01s7a` shows it as a table.
- Swung carols are still written on the straight slot grid; playback (`src/swing.ts`) sounds every odd slot a third of a slot late, so slot pairs play long-short 2:1. Read swing with `isSwung(slug)`.
- One file per carol: `data/carols/<slug>.json` with `title`, `tune?`, `tempo`, `melody`.
- `tempo` is the ♩ the blog plays the carol at (the tally's 2× doubles it). Set it with the transcriber's tempo slider; Save writes it with the melody.
- `melody` is one token per 16th-note slot: `1`–`7` scale degree, `'`/`,` suffix for octave above/below, `#`/`b` prefix for sharp/flat, space for rest. No holds or bar lines.
- No key is stored: degrees are read against the major scale (a minor third is `b3`). Playback defaults to B♭ major (middle-octave 1 = B♭3) at ♩ = 100. Instruments sound two octaves above that (`OCTAVE_SHIFT` in `src/player.ts`), at real cracker-toy pitch. Carol playback and the transcriber use the bell. The key slider changes playback only and is never saved.
- Parse with `parseMelody` (`src/melody.ts`); convert to MIDI with `midiFor` (`src/pitch.ts`).
