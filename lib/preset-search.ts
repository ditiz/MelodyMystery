import type { PlaylistPreset } from "@/types/Playlist";
import { decadesIn, STYLES, wordsForDecade } from "./playlist-styles";

export interface FoundPreset {
	preset: PlaylistPreset;
	/** Who plays in it, when that is the reason why it was found. */
	artist?: string;
}

/** What a word is worth, depending on where it was found. */
const NAME = 10;
const STYLE = 5;
const DESCRIPTION = 4;
const ARTIST = 3;

/** Said in a search without telling anything about the playlist. */
const FILLERS = new Set(
	"the a an and of for in my best some with de du des la le les et song songs music musique playlist playlists".split(
		" ",
	),
);

const plain = (text: string) =>
	text
		.toLowerCase()
		.normalize("NFD")
		.replace(/[\p{M}'’]/gu, "")
		.replace(/\br\s*(?:&|n|and)\s*b\b/g, "rnb");

const lettersOf = (word: string) => word.replace(/[^\p{L}\p{N}]/gu, "");

/** "AC/DC" can be looked for as "ac", "dc" and "acdc". */
function wordsOf(text: string): string[] {
	const words = plain(text)
		.split(/\s+/)
		.flatMap((word) => [...word.split(/[^\p{L}\p{N}]+/u), lettersOf(word)]);
	return [...new Set(words)].filter(Boolean);
}

/** The same, and also written as a single word: "gunsnroses". */
const wordsOfName = (name: string) => [
	...new Set([...wordsOf(name), lettersOf(plain(name))]),
];

function wordsOfQuery(query: string): string[] {
	const words = plain(query).split(/\s+/).map(lettersOf).filter(Boolean);
	const telling = words.filter((word) => !FILLERS.has(word));
	return telling.length ? telling : words;
}

/** From this length, a word with a typo can also be one still being typed. */
const LONG_ENOUGH = 5;

/** Letters to add, remove, replace or swap to turn `typed` into `word`. */
function countTypos(typed: string, word: string): number {
	let beforeLast: number[] = [];
	let last = Array.from({ length: word.length + 1 }, (_, j) => j);

	for (let i = 1; i <= typed.length; i++) {
		const row = [i];
		for (let j = 1; j <= word.length; j++) {
			const isSame = typed[i - 1] === word[j - 1];
			row[j] = Math.min(
				last[j] + 1,
				row[j - 1] + 1,
				last[j - 1] + (isSame ? 0 : 1),
			);
			if (typed[i - 1] === word[j - 2] && typed[i - 2] === word[j - 1]) {
				row[j] = Math.min(row[j], beforeLast[j - 2] + 1);
			}
		}
		beforeLast = last;
		last = row;
	}
	return typed.length < LONG_ENOUGH ? last[word.length] : Math.min(...last);
}

/** Short words look too much like each other to guess. */
const typosAllowed = ({ length }: string) =>
	length < 4 ? 0 : length < 8 ? 1 : 2;

/** From 0, not the same word, to 1. */
function closeness(typed: string, word: string, forgivesTypos: boolean) {
	if (word === typed) return 1;
	if (word.startsWith(typed)) return 0.75;
	// Nearly nobody gets the first letter wrong, and it avoids many mistakes
	if (!forgivesTypos || word[0] !== typed[0]) return 0;

	const typos = countTypos(typed, word);
	return typos <= typosAllowed(typed) ? 0.5 / typos : 0;
}

interface Field {
	words: string[];
	weight: number;
	artist?: string;
}

/** There are thousands of artists: "rap" would find every Raphael. */
const ARTIST_START = 4;

function closenessTo(field: Field, typed: string, forgivesTypos: boolean) {
	const isExact = field.artist && typed.length < ARTIST_START;
	return Math.max(
		...field.words.map((word) =>
			isExact ? Number(word === typed) : closeness(typed, word, forgivesTypos),
		),
	);
}

function fieldsOf(preset: PlaylistPreset, artists: string[]): Field[] {
	const { name, description, styles } = preset;
	const decadesOf = (text: string) => decadesIn(text).flatMap(wordsForDecade);

	return [
		{ words: [...wordsOfName(name), ...decadesOf(name)], weight: NAME },
		{
			words: [
				...styles.flatMap((style) =>
					wordsOf(`${STYLES[style].label} ${STYLES[style].words}`),
				),
				...decadesOf(description),
			],
			weight: STYLE,
		},
		{ words: wordsOf(description), weight: DESCRIPTION },
		// Sorted by number of songs: Nirvana matters more in Grunge than in Rock
		...artists.map((artist, i) => ({
			words: wordsOfName(artist),
			weight: ARTIST / (1 + i / 20),
			artist,
		})),
	];
}

const countWords = (name: string) => name.split(" ").length;

/** "David Guetta" and not "David Bowie", even though both are a David. */
function closestArtist(
	fields: Field[],
	typed: string[],
	forgivesTypos: boolean,
) {
	let closest: string | undefined;
	let most = 0;
	for (const field of fields) {
		if (!field.artist) continue;
		const nbFound = typed.filter((word) =>
			closenessTo(field, word, forgivesTypos),
		).length;
		if (nbFound > most) {
			most = nbFound;
			closest = field.artist;
		}
	}
	return closest;
}

/**
 * Search in the names, styles, decades, descriptions and artists of presets.
 * Creating it is slow, using it is not.
 */
export function createPresetSearch(
	presets: PlaylistPreset[],
	artistsOf: Record<string, string[]> = {},
) {
	const entries = presets.map((preset) => ({
		preset,
		fields: fieldsOf(preset, artistsOf[preset.id] ?? []),
	}));

	const rank = (typed: string[], forgivesTypos: boolean) =>
		entries.map(({ preset, fields }) => {
			let score = 0;
			let nbFound = 0;
			let isByArtist = false;

			for (const word of typed) {
				let best = 0;
				let field: Field | undefined;
				for (const candidate of fields) {
					// Not even a perfect match would do better
					if (candidate.weight <= best) continue;
					const points =
						closenessTo(candidate, word, forgivesTypos) * candidate.weight;
					if (points > best) {
						best = points;
						field = candidate;
					}
				}
				if (!field) continue;
				score += best;
				nbFound++;
				isByArtist ||= field.artist !== undefined;
			}

			const artist = isByArtist
				? closestArtist(fields, typed, forgivesTypos)
				: undefined;
			return {
				found: artist ? { preset, artist } : { preset },
				score,
				nbFound,
			};
		});

	return (query: string): FoundPreset[] => {
		const typed = wordsOfQuery(query);
		if (!typed.length) return presets.map((preset) => ({ preset }));

		// Guess typos only when the words as they are lead nowhere
		let ranked = rank(typed, false);
		if (!ranked.some(({ nbFound }) => nbFound === typed.length)) {
			ranked = rank(typed, true);
		}

		const most = Math.max(...ranked.map(({ nbFound }) => nbFound));
		if (!most) return [];
		return ranked
			.filter(({ nbFound }) => nbFound === most)
			.sort(
				(a, b) =>
					b.score - a.score ||
					// "Rock" before "Hard Rock"
					countWords(a.found.preset.name) - countWords(b.found.preset.name),
			)
			.map(({ found }) => found);
	};
}
