import { toLatin } from "./latin";
import { peel, type SongName, squash } from "./song-title";

const API_URL = "https://itunes.apple.com";
/** For all the calls about one song: the player is waiting. */
const TIMEOUT = 1_500;
/** Apple accepts about 20 calls a minute. */
const PAUSE = 60_000;

const JAPANESE = /[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}]/u;

interface StoreSong {
	trackId: number;
	artistName: string;
	trackName: string;
}

let pausedUntil = 0;

async function ask(
	path: "search" | "lookup",
	params: Record<string, string>,
	signal: AbortSignal,
): Promise<StoreSong[]> {
	const url = new URL(path, API_URL);
	url.search = new URLSearchParams(params).toString();

	const response = await fetch(url, { signal });
	if (!response.ok) throw new Error(`Apple answered ${response.status}`);

	const { results = [] } = (await response.json()) as { results?: StoreSong[] };
	return results.filter((song) => song.artistName && song.trackName);
}

const search = (term: string, store: Record<string, string>) => ({
	term,
	media: "music",
	entity: "song",
	limit: "25",
	...store,
});
const US = { country: "US", lang: "en_us" };
const JAPAN = { country: "JP", lang: "ja_jp" };

const songOf = ({ trackName }: StoreSong) => peel(trackName).rest;

/** Lower case words, with a space on both sides of each. */
const wordsOf = (text: string) =>
	` ${text
		.replace(/['’`]/g, "")
		.split(/[^\p{L}\p{N}\p{M}&]+/u)
		.map(squash)
		.filter(Boolean)
		.join(" ")} `;

/** Tells whether names can be read in what YouTube says about a video. */
function createReader(heard: string) {
	const text = `${heard} ${toLatin(heard)}`;
	const words = wordsOf(text);
	const letters = squash(text);

	const hasSong = (song: string) =>
		!!squash(song) && words.includes(wordsOf(song));

	const hasArtist = (artist: string) => {
		const lead = artist.split(/,|\s&\s|\s(?:feat|ft)\.?\s/i)[0];
		return [artist, lead, lead.replace(/^the\s+(?=.{4})/i, "")].some(
			(name) =>
				hasSong(name) ||
				// Channels are written without spaces, short names could be anywhere
				(squash(name).length > 3 && letters.includes(squash(name))),
		);
	};

	return { hasSong, hasArtist };
}

/** The name of the same track in the US, found by its Japanese name. */
async function findJapanese(
	{ artist, song }: SongName,
	heard: string,
	signal: AbortSignal,
) {
	const { hasArtist, hasSong } = createReader(heard);

	const results = await ask(
		"search",
		search(`${artist} ${song}`.trim(), JAPAN),
		signal,
	);
	// "晩餐歌 - Bansanka" is both names of one song
	const isSame = (r: StoreSong) =>
		[songOf(r), ...songOf(r).split(" - ")].some(
			(part) => squash(part) === squash(song),
		);
	const same = results.filter((r) =>
		artist ? isSame(r) : hasArtist(r.artistName) && hasSong(songOf(r)),
	);
	if (!same.length) return null;

	const abroad = await ask(
		"lookup",
		{ id: same.map((r) => r.trackId).join(","), ...US },
		signal,
	);
	return abroad.find(
		(track) =>
			hasArtist(track.artistName) ||
			same.some((r) => r.trackId === track.trackId && hasArtist(r.artistName)),
	);
}

/** The result whose artist and song are both in the title, or the channel. */
async function findReadable(
	{ artist, song }: SongName,
	heard: string,
	signal: AbortSignal,
) {
	const { hasArtist, hasSong } = createReader(heard);

	const results = await ask(
		"search",
		search(`${artist} ${song}`.trim(), US),
		signal,
	);
	return (
		results
			.filter((r) => hasArtist(r.artistName) && hasSong(songOf(r)))
			// "Home" is also in "Home Sweet Home"
			.toSorted((a, b) => songOf(b).length - songOf(a).length)[0]
	);
}

/**
 * How Apple writes this song in the US, where names are in Latin letters. Null
 * when it does not know, does not answer in time, or when nothing proves that
 * it is the same song: `heard` is what YouTube says about it.
 */
export async function findStoreName(
	name: SongName,
	heard: string,
): Promise<Pick<SongName, "artist" | "song"> | null> {
	if (Date.now() < pausedUntil) return null;

	const find = JAPANESE.test(name.artist + name.song)
		? findJapanese
		: findReadable;

	try {
		const found = await find(name, heard, AbortSignal.timeout(TIMEOUT));
		return found ? { artist: found.artistName, song: songOf(found) } : null;
	} catch (error) {
		// A refusal has no CORS headers, so it can look like a network error
		if ((error as Error).name !== "TimeoutError") {
			pausedUntil = Date.now() + PAUSE;
		}
		return null;
	}
}
