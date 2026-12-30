import { clearName } from "./clear-name";
import type { DeezerSong } from "./deezer-api";
import {
	PlaybackError,
	type PlaybackFailure,
	type SongPlayer,
} from "./song-player";
import { nameFrom, type SongName } from "./song-title";

/** Preview links stop working after 15 minutes, a game can last longer. */
const REFRESH_AFTER = 10 * 60_000;
const PLAY_TIMEOUT = 10_000;

/** Plays Deezer's 30 seconds previews in a plain audio element. */
export async function createDeezerPlayer(): Promise<SongPlayer> {
	const audio = new Audio();
	audio.loop = true;

	let playlistUrl = "";
	let hitsUrl = "";
	const songs = new Map<string, DeezerSong & { givenAt: number }>();
	const names = new Map<string, Promise<SongName>>();
	let wanted = "";

	const fetchSongs = async (url: string) => {
		const response = await fetch(url);
		if (response.status === 404) {
			throw new Error("Playlist not found or private");
		}
		if (!response.ok) throw new Error("Deezer is not responding");

		const list: DeezerSong[] = await response.json();
		// The hits can change on the way: keep those the game has started with
		const givenAt = Date.now();
		for (const song of list) songs.set(song.id, { ...song, givenAt });
	};

	const isOld = (songId: string) => {
		const song = songs.get(songId);
		return !!song && Date.now() - song.givenAt > REFRESH_AFTER;
	};

	/** If it fails the old links may still have a few minutes left. */
	const renew = async (songId: string) => {
		// The game may have started with the hits or, without them, the playlist
		for (const url of [hitsUrl, playlistUrl]) {
			if (isOld(songId)) await fetchSongs(url).catch(() => {});
		}
	};

	const readName = (songId: string) => {
		const song = songs.get(songId);
		return song ? nameFrom(song.artist, song.title) : null;
	};

	return {
		async loadPlaylist(playlistId, nbHits) {
			playlistUrl = `/api/deezer/playlists/${playlistId}?hits=0`;
			hitsUrl = `/api/deezer/playlists/${playlistId}?hits=${nbHits}`;
			songs.clear();
			await fetchSongs(hitsUrl);
			return [...songs.keys()];
		},

		readName: async (songId) => readName(songId),

		async getName(songId) {
			const read = readName(songId);
			if (!read) return null;

			const name = names.get(songId) ?? clearName(read);
			names.set(songId, name);
			return name;
		},

		// Those without a preview never get here
		canPlay: async (songId) => songs.has(songId),

		unlock: () => audio.load(),

		async play(songId) {
			wanted = songId;
			await renew(songId);

			const song = songs.get(songId);
			// Another one may have been asked while the links were renewed
			if (!song || wanted !== songId) throw new PlaybackError("refused");

			audio.src = song.preview;

			const { promise, resolve, reject } = Promise.withResolvers<void>();
			const fail = (reason: PlaybackFailure) =>
				reject(new PlaybackError(reason));
			const timer = setTimeout(() => fail("timeout"), PLAY_TIMEOUT);

			audio
				.play()
				.then(resolve, (error: Error) =>
					fail(error.name === "NotAllowedError" ? "autoplay" : "refused"),
				);

			try {
				await promise;
			} finally {
				clearTimeout(timer);
			}
			// Previews always play from their start
			return 0;
		},

		stop() {
			wanted = "";
			audio.pause();
		},

		setVolume(volume) {
			audio.volume = volume / 100;
		},

		destroy() {
			wanted = "";
			audio.pause();
			audio.removeAttribute("src");
			audio.load();
		},
	};
}
