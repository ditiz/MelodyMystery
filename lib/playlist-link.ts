import type { MusicSource, PlaylistRef } from "./music-source";

const YOUTUBE_ID = /^[\w-]{10,}$/;
const DEEZER_ID = /^\d+$/;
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
 * service it belongs to; a bare id is read as one of the selected source.
 */
export function parsePlaylistLink(
	input: string,
	source: MusicSource,
): PlaylistRef | null {
	const value = input.trim();
	const isId = source === "deezer" ? DEEZER_ID : YOUTUBE_ID;
	if (isId.test(value)) return { source, id: value };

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
