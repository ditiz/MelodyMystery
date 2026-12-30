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
	/**
	 * Ids of the songs that can be asked: only the hits for a preset made for one
	 * artist, `nbHits` at most. Rejects with a message to display.
	 */
	loadPlaylist: (playlistId: string, nbHits: number) => Promise<string[]>;
	/** What the source says, right away: the artist may be missing. */
	readName: (songId: string) => Promise<SongName | null>;
	/**
	 * The name to display, completed by Apple if needed. Only for songs about to
	 * be seen. Null when it is unknown, which keeps the song out of the game.
	 */
	getName: (songId: string) => Promise<SongName | null>;
	/**
	 * To call in a click when the first song is only asked after it, as in a
	 * battle: Safari lets a player make sound once a click has reached it.
	 */
	unlock: () => void;
	/**
	 * Resolves once the song is audible, with the second it started at. Rejects
	 * with a PlaybackError.
	 *
	 * @param start where another device started it. A good place by default.
	 */
	play: (songId: string, start?: number) => Promise<number>;
	/** Silence, until another song is asked. */
	stop: () => void;
	/** Tries a song without a sound. Does not disturb the one that plays. */
	canPlay: (songId: string) => Promise<boolean>;
	/** From 0 to 100. */
	setVolume: (volume: number) => void;
	destroy: () => void;
}
