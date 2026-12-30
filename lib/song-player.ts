import type { SongName } from "./song-title";

/**
 * - `refused`: this song cannot be played here (removed, private, blocked...).
 *   Another one may work.
 * - `autoplay`: the browser wants a click before it lets sound out.
 * - `timeout`: the song was accepted but never started.
 */
export type PlaybackFailure = "refused" | "autoplay" | "timeout";

export class PlaybackError extends Error {
	constructor(readonly reason: PlaybackFailure) {
		super(`Playback failed: ${reason}`);
	}
}

/** What a music source has to provide for the game to run on it. */
export interface SongPlayer {
	/** Ids of the songs that can be asked. Rejects with a message to display. */
	loadPlaylist: (playlistId: string) => Promise<string[]>;
	/** Null when the name is unknown, which keeps the song out of the game. */
	getName: (songId: string) => Promise<SongName | null>;
	/** Resolves once the song is audible, rejects with a PlaybackError. */
	play: (songId: string) => Promise<void>;
	/** From 0 to 100. */
	setVolume: (volume: number) => void;
	destroy: () => void;
}
