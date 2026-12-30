/**
 * What presets can be filtered by, in the order of the page. `words` are other
 * names for the style, that the search understands but nobody sees.
 */
export const STYLES = {
	hits: { label: "Hits", words: "charts popular tubes" },
	moods: { label: "Party & moods", words: "fête soirée slow" },
	pop: { label: "Pop", words: "" },
	rock: { label: "Rock", words: "guitar" },
	metal: { label: "Metal", words: "heavy" },
	rap: { label: "Rap & R&B", words: "hip-hop urban" },
	dance: { label: "Dance", words: "electro electronic techno edm club dj" },
	soul: { label: "Soul, jazz & country", words: "groove" },
	classical: { label: "Classical", words: "classique orchestra instrumental" },
	latin: { label: "Latin", words: "latino spanish español" },
	indian: { label: "Indian", words: "india inde indien indienne desi" },
	world: { label: "World", words: "monde international" },
	french: { label: "French", words: "france français française" },
	screen: {
		label: "Movies & games",
		words: "film cinéma soundtrack ost tv series",
	},
	artists: { label: "Artists", words: "band singer" },
} as const;

export type Style = keyof typeof STYLES;

interface Described {
	name: string;
	description: string;
	styles: Style[];
}

/** Without a style or a decade, everything matches. */
export const isIn = (
	{ name, description, styles }: Described,
	style: Style | null,
	decade: number | null,
) =>
	(style === null || styles.includes(style)) &&
	(decade === null || decadesIn(`${name} ${description}`).includes(decade));

/** Decades named in a text, by their first year: "the late 80s" is 1980. */
export function decadesIn(text: string): number[] {
	const years = [...text.matchAll(/\b(19|20)?(\d0)s\b/g)].map(
		([, century, decade]) =>
			Number((century ?? (decade < "50" ? "20" : "19")) + decade),
	);
	return [...new Set(years)];
}

/** 1980 is the 80s, but 2010 is the 2010s. */
export const decadeLabel = (year: number) =>
	`${year < 2000 ? year % 100 : year}s`;

const SPOKEN: Record<number, string> = {
	1950: "fifties",
	1960: "sixties",
	1970: "seventies",
	1980: "eighties",
	1990: "nineties",
};

/** Every way to look for a decade. */
export const wordsForDecade = (year: number) =>
	[decadeLabel(year), `${year}s`, SPOKEN[year]].filter(Boolean);
