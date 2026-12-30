// Server side only: Deezer does not let browsers call its API directly.
import { MIN_HITS } from "./hits";
import {
	deezerIdFromUrl,
	isDeezerShareLink,
	isOnDomain,
} from "./playlist-link";
import { PLAYLIST_PRESETS } from "./playlist-presets";
import { nameFrom, nameKey } from "./song-title";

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
/** Many are other versions of the same songs. */
const MAX_TOP = 100;
const MAX_REDIRECTS = 5;
const TIMEOUT = 8_000;
const NOT_FOUND = 800;

/** They are at the top every December, whoever sings them. */
const CHRISTMAS =
	/christmas|xmas|no[eë]l|jingle bell|santa (claus|baby)|let it snow|drummer boy|(holy|silent) night|feliz navidad|winter wonderland|minuit,? chr[eé]tien|douce nuit/i;
const LAST_PART = /,? (pt|part)\.? \d+$/i;

/** Those that have a preview, or null when Deezer does not know the list. */
async function fetchTracks(path: string): Promise<DeezerSong[] | null> {
	const response = await fetch(`https://api.deezer.com/${path}`, {
		cache: "no-store",
		signal: AbortSignal.timeout(TIMEOUT),
	});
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

/** Songs of a public playlist that have a preview, or null if it is unknown. */
export const fetchPlaylistSongs = (playlistId: string) =>
	fetchTracks(`playlist/${playlistId}/tracks?limit=${MAX_SONGS}`);

/**
 * The most popular songs of an artist, first one first. Each one is there once,
 * in one version: with two, two answers would be right.
 */
export async function fetchArtistHits(artistId: number, nbHits: number) {
	const songs = await fetchTracks(`artist/${artistId}/top?limit=${MAX_TOP}`);

	const hits = new Map<string, DeezerSong>();
	for (const song of songs ?? []) {
		if (CHRISTMAS.test(song.title)) continue;
		const { song: name } = nameFrom(song.artist, song.title);
		const key = nameKey(name.replace(LAST_PART, ""));
		if (!hits.has(key)) hits.set(key, song);
	}

	const isMedley = ({ title }: DeezerSong) => {
		const parts = title.split(" / ");
		return parts.length > 1 && parts.some((part) => hits.has(nameKey(part)));
	};
	return [...hits.values()].filter((song) => !isMedley(song)).slice(0, nbHits);
}

/**
 * What to play for a playlist. Those we made for one artist miss many of their
 * hits, so the hits are played instead when there are enough of them. With no
 * hits asked, the playlist is given as it is.
 */
export async function fetchSongs(playlistId: string, nbHits: number) {
	const preset = PLAYLIST_PRESETS.deezer.find(({ id }) => id === playlistId);

	if (preset?.artistId && nbHits > 0) {
		try {
			const hits = await fetchArtistHits(preset.artistId, nbHits);
			if (hits.length >= MIN_HITS) return hits;
		} catch (error) {
			console.error(error);
		}
	}
	return fetchPlaylistSongs(playlistId);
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
