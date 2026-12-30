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
	const songs = new Map<string, DeezerSong & { givenAt: number }>();
	const names = new Map<string, Promise<SongName>>();
	let wanted = "";

	const fetchSongs = async () => {
		const response = await fetch(playlistUrl);
		if (response.status === 404) {
			throw new Error("Playlist not found or private");
		}
		if (!response.ok) throw new Error("Deezer is not responding");

		const list: DeezerSong[] = await response.json();
		// The hits can change on the way: keep those the game has started with
		const givenAt = Date.now();
		for (const song of list) songs.set(song.id, { ...song, givenAt });
	};

	const readName = (songId: string) => {
		const song = songs.get(songId);
		return song ? nameFrom(song.artist, song.title) : null;
	};

	return {
		async loadPlaylist(playlistId, nbHits) {
			playlistUrl = `/api/deezer/playlists/${playlistId}?hits=${nbHits}`;
			songs.clear();
			await fetchSongs();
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

		async play(songId) {
			wanted = songId;
			const { givenAt = Date.now() } = songs.get(songId) ?? {};
			if (Date.now() - givenAt > REFRESH_AFTER) {
				// If it fails the old links may still have a few minutes left
				await fetchSongs().catch(() => {});
			}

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
		},

		setVolume(volume) {
			audio.volume = volume / 100;
		},

		destroy() {
			audio.pause();
			audio.removeAttribute("src");
			audio.load();
		},
	};
}
