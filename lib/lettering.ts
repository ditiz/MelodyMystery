import metrics from "./lettering-metrics.json";

/**
 * Words drawn as an equalizer: every letter is a bar that fills its column,
 * whatever its height. A taller letter gets a bigger size and a narrower width
 * axis, so strokes keep their weight instead of being stretched.
 */

/** Height of the sound at `x`, both from 0 to 1. */
export type Wave = (x: number) => number;

export interface Box {
	width: number;
	height: number;
	/** Space between letters and between lines. */
	gap: number;
}

export interface Letter {
	char: string;
	line: number;
	/** The column the ink fills. */
	left: number;
	width: number;
	top: number;
	bottom: number;
	/** How to draw it: `translate(x, y) scale(stretch, 1)`. */
	x: number;
	y: number;
	size: number;
	wdth: number;
	stretch: number;
}

/** Ink edges in ems at both ends of the width axis, then room for accents. */
type Glyph = [
	narrowLeft: number,
	narrowRight: number,
	wideLeft: number,
	wideRight: number,
	above?: number,
	below?: number,
];

const CAP_HEIGHT = metrics.capHeight;
const GLYPHS = metrics.glyphs as unknown as Record<string, Glyph>;
const WDTH_MIN = 50;
const WDTH_MAX = 150;

const MAX_LINES = 3;
const MAX_LINE_LENGTH = 12;
/** A lone word is never lower than this part of its box. */
const LOWEST = 0.42;
/** How far a line can grow into the next one, as a part of its height. */
const SWING = 0.3;
/** Column of a space, compared to one em for the letters. */
const SPACE = 0.12;

const mix = (from: number, to: number, t: number) => from + (to - from) * t;
const clamp = (value: number, min: number, max: number) =>
	Math.min(max, Math.max(min, value));

const wordsOf = (name: string) =>
	name.toUpperCase().replaceAll("’", "'").split(/\s+/).filter(Boolean);

/** Capitals the font can draw, on three lines at most. */
export function splitName(name: string): string[] {
	const words = wordsOf(name)
		.map((word) => [...word].filter((char) => char in GLYPHS).join(""))
		.filter(Boolean);
	if (!words.length) return ["?"];

	// Too many words: join the shortest neighbours
	while (words.length > MAX_LINES) {
		const lengths = words.slice(1).map((w, i) => words[i].length + w.length);
		const shortest = lengths.indexOf(Math.min(...lengths));
		words.splice(shortest, 2, words[shortest] + words[shortest + 1]);
	}

	return words.map((word) => word.slice(0, MAX_LINE_LENGTH));
}

/** False when a name would lose letters or the spaces between its words. */
export const isFullyDrawn = (name: string) =>
	splitName(name).join(" ") === wordsOf(name).join(" ");

const inkWidth = ([left, right, wideLeft, wideRight]: Glyph, wide: number) =>
	mix(right - left, wideRight - wideLeft, wide);

/** Splits the width in columns: an I needs less than an M, though not by much. */
function columns(line: string, { width, gap }: Box) {
	const chars = [...line];
	const weights = chars.map((char) =>
		char === " " ? SPACE : Math.sqrt(inkWidth(GLYPHS[char], 0.5)),
	);
	const total = weights.reduce((sum, weight) => sum + weight, 0);
	const available = width - gap * (chars.length - 1);

	let left = 0;
	return chars
		.map((char, i) => {
			const column = { char, left, width: (weights[i] / total) * available };
			left += column.width + gap;
			return column;
		})
		.filter(({ char }) => char !== " ");
}

/** Finds the size and width axis that make a glyph fill a rectangle. */
function fit(char: string, left: number, width: number, height: number) {
	const glyph = GLYPHS[char];
	const [narrowLeft, , wideLeft, , above = 0, below = 0] = glyph;

	const size = height / (CAP_HEIGHT + above + below);
	const narrow = inkWidth(glyph, 0);
	const wide = clamp(
		(width / size - narrow) / (inkWidth(glyph, 1) - narrow),
		0,
		1,
	);
	const stretch = width / (size * inkWidth(glyph, wide));

	return {
		size,
		stretch,
		wdth: mix(WDTH_MIN, WDTH_MAX, wide),
		x: left - mix(narrowLeft, wideLeft, wide) * size * stretch,
		rise: below * size,
	};
}

export function layoutLettering(
	lines: readonly string[],
	box: Box,
	wave: Wave,
): Letter[] {
	const lineHeight = box.height / lines.length;
	const letters: Letter[] = [];
	let previous: Letter[] = [];

	lines.forEach((text, line) => {
		const isLast = line === lines.length - 1;

		previous = columns(text, box).map(({ char, left, width }) => {
			const level = clamp(wave((left + width / 2) / box.width), 0, 1);

			let top = 0;
			if (lines.length === 1) {
				top = box.height * (1 - mix(LOWEST, 1, level));
			} else if (line > 0) {
				// Rest under whatever hangs from the line above
				const above = previous.filter(
					(l) => l.left < left + width && left < l.left + l.width,
				);
				top = Math.max(...above.map((l) => l.bottom)) + box.gap;
			}

			// Odd lines swing the other way, so that no line gets crushed
			const swing = (line % 2 ? 0.5 - level : level - 0.5) * 2 * SWING;
			const bottom = isLast ? box.height : lineHeight * (line + 1 + swing);

			const { rise, ...drawing } = fit(char, left, width, bottom - top);
			return {
				char,
				line,
				left,
				width,
				top,
				bottom,
				y: bottom - rise,
				...drawing,
			};
		});

		letters.push(...previous);
	});

	return letters;
}
