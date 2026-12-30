import type { MusicSource, PlaylistRef } from "./music-source";

const YOUTUBE_ID = /^[\w-]{10,}$/;
const DEEZER_ID = /^\d+$/;
/** Ids that cannot be a search, unlike "2000" or "soundtracks". YouTube starts
 * those of playlists with a few known letters. */
const YOUTUBE_ID_ALONE = /^(PL|UU|FL|LL|OL|RD)[\w-]{16,}$/;
const DEEZER_ID_ALONE = /^\d{6,}$/;
const DEEZER_PATH = /^\/(?:[a-z-]+\/)?playlist\/(\d+)\/?$/i;

export const isOnDomain = (url: URL, domain: string) =>
	url.hostname === domain || url.hostname.endsWith(`.${domain}`);

const toUrl = (input: string) => {
	const value = input.trim();
	return URL.parse(value.includes("://") ? value : `https://${value}`);
};

export const deezerIdFromUrl = (url: URL) =>
	isOnDomain(url, "deezer.com")
		? (url.pathname.match(DEEZER_PATH)?.[1] ?? null)
		: null;

function youtubeIdFromUrl(url: URL) {
	if (!isOnDomain(url, "youtube.com") && !isOnDomain(url, "youtu.be")) {
		return null;
	}
	const id = url.searchParams.get("list");
	return id && YOUTUBE_ID.test(id) ? id : null;
}

/**
 * Read a playlist from what people actually paste. A link says by itself which
 * service it belongs to; a bare id is only read when its source is given.
 */
export function parsePlaylistLink(
	input: string,
	source?: MusicSource,
): PlaylistRef | null {
	const value = input.trim();
	const isId = source === "deezer" ? DEEZER_ID : YOUTUBE_ID;
	if (source && isId.test(value)) return { source, id: value };

	const url = toUrl(value);
	if (!url) return null;

	const deezerId = deezerIdFromUrl(url);
	if (deezerId) return { source: "deezer", id: deezerId };

	const youtubeId = youtubeIdFromUrl(url);
	return youtubeId ? { source: "youtube", id: youtubeId } : null;
}

/** Links made by Deezer's share button hide the id behind a redirect. */
export const isDeezerShareLink = (input: string) =>
	toUrl(input)?.hostname === "link.deezer.com";

/** What the search field holds. */
export type Typed =
	| { is: "search" }
	| { is: "playlist"; playlist: PlaylistRef }
	| { is: "share link"; link: string }
	| { is: "other link" };

function sourceOfId(value: string): MusicSource | undefined {
	if (DEEZER_ID_ALONE.test(value)) return "deezer";
	if (YOUTUBE_ID_ALONE.test(value)) return "youtube";
}

function isLink(value: string) {
	if (/^https?:\/\//i.test(value)) return true;
	const url = toUrl(value);
	return Boolean(
		url &&
			["youtube.com", "youtu.be", "deezer.com"].some((domain) =>
				isOnDomain(url, domain),
			),
	);
}

/** People search and paste in the same field. */
export function readTyped(text: string): Typed {
	const value = text.trim();
	const idSource = sourceOfId(value);
	if (!idSource && !isLink(value)) return { is: "search" };
	if (isDeezerShareLink(value)) return { is: "share link", link: value };

	const playlist = parsePlaylistLink(value, idSource);
	return playlist ? { is: "playlist", playlist } : { is: "other link" };
}
