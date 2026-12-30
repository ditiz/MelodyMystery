// Server side only: Deezer does not let browsers call its API directly.
import {
	deezerIdFromUrl,
	isDeezerShareLink,
	isOnDomain,
} from "./playlist-link";

export interface DeezerSong {
	id: string;
	artist: string;
	title: string;
	/** 30 seconds mp3. The link stops working 15 minutes after it was given. */
	preview: string;
}

interface DeezerTracks {
	data?: {
		id: number;
		title_short: string;
		preview: string;
		artist: { name: string };
	}[];
	error?: { code: number; message: string };
}

const MAX_SONGS = 500;
const MAX_REDIRECTS = 5;
const TIMEOUT = 8_000;
const NOT_FOUND = 800;

/** Songs of a public playlist that have a preview, or null if it is unknown. */
export async function fetchPlaylistSongs(
	playlistId: string,
): Promise<DeezerSong[] | null> {
	const response = await fetch(
		`https://api.deezer.com/playlist/${playlistId}/tracks?limit=${MAX_SONGS}`,
		{ cache: "no-store", signal: AbortSignal.timeout(TIMEOUT) },
	);
	if (!response.ok) throw new Error(`Deezer answered ${response.status}`);

	// Errors come with a 200
	const { data = [], error } = (await response.json()) as DeezerTracks;
	if (error?.code === NOT_FOUND) return null;
	if (error) throw new Error(`Deezer error: ${error.message}`);

	return data
		.filter((track) => track.preview)
		.map((track) => ({
			id: String(track.id),
			artist: track.artist.name,
			title: track.title_short,
			preview: track.preview,
		}));
}

/** Playlist id behind a share link. Only ever sends requests to deezer.com. */
export async function resolveShareLink(link: string): Promise<string | null> {
	if (!isDeezerShareLink(link)) return null;

	let url = URL.parse(link.includes("://") ? link : `https://${link}`);

	for (let i = 0; i < MAX_REDIRECTS && url; i++) {
		if (url.protocol !== "https:" || !isOnDomain(url, "deezer.com")) break;

		const id = deezerIdFromUrl(url);
		if (id) return id;

		const response = await fetch(url, {
			redirect: "manual",
			signal: AbortSignal.timeout(TIMEOUT),
		});
		const location = response.headers.get("location");
		url = location ? URL.parse(location, url) : null;
	}

	return null;
}
