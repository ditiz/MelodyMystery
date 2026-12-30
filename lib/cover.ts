import type { PlaylistRef } from "./music-source";
import { PIGMENTS } from "./pigments";
import { PLAYLIST_PRESETS } from "./playlist-presets";
import type { WaveName } from "./waves";

export interface CoverStyle {
	ground: string;
	/** One per line of the name. */
	inks: readonly [string, string, string];
	wave: WaveName;
}

const [SUN, CORAL, GRAPE, MINT] = PIGMENTS;
const NIGHT = "var(--color-night)";
const INK = "var(--color-ink)";
const PAPER = "var(--color-paper)";

const COLORS: Omit<CoverStyle, "wave">[] = [
	{ ground: CORAL, inks: [INK, SUN, INK] },
	{ ground: SUN, inks: [INK, INK, INK] },
	{ ground: NIGHT, inks: [GRAPE, SUN, GRAPE] },
	{ ground: MINT, inks: [INK, PAPER, INK] },
	{ ground: GRAPE, inks: [SUN, INK, SUN] },
	{ ground: PAPER, inks: [CORAL, NIGHT, CORAL] },
];

// One more than the colors, so that the pairs take long to come back
const SHAPES: WaveName[] = [
	"spikes",
	"climb",
	"swell",
	"roll",
	"valley",
	"drop",
	"beat",
];

/** Small and stable, nothing more is asked from it (FNV-1a). */
function hash(text: string) {
	let value = 0x811c9dc5;
	for (const char of text) {
		value = Math.imul(value ^ (char.codePointAt(0) ?? 0), 0x01000193) >>> 0;
	}
	return value;
}

/** Every playlist has its own cover, drawn from nothing but its id. */
export function coverFor({ source, id }: PlaylistRef): CoverStyle {
	// Presets are seen side by side, so they take turns
	const preset = PLAYLIST_PRESETS[source].findIndex((p) => p.id === id);
	const [color, shape] =
		preset === -1 ? [hash(id), hash(`${id} shape`)] : [preset, preset];

	return {
		...COLORS[color % COLORS.length],
		wave: SHAPES[shape % SHAPES.length],
	};
}
