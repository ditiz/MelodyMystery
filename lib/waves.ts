import type { Wave } from "./lettering";

const { PI, sin } = Math;

/** Shapes a word can rest in. */
export const WAVES = {
	swell: (x) => sin(x * PI),
	valley: (x) => 1 - sin(x * PI),
	climb: (x) => x,
	drop: (x) => 1 - x,
	roll: (x) => 0.5 + 0.5 * sin(x * PI * 4),
	spikes: (x) => 0.5 + 0.5 * sin(x * 19 + 1),
	beat: (x) => 0.5 + 0.3 * sin(x * 13) + 0.2 * sin(x * 29 + 2),
	title: (x) => 0.5 + 0.34 * sin(x * 17 - 0.9) + 0.16 * sin(x * 41),
} satisfies Record<string, Wave>;

export type WaveName = keyof typeof WAVES;

/** What an equalizer would show after `seconds` of music. */
export const playingWave =
	(seconds: number): Wave =>
	(x) =>
		0.5 +
		0.28 * sin(x * 11 + seconds * 6.1) +
		0.22 * sin(x * 23 - seconds * 9.7);
