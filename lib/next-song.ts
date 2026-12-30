import { buildChoices, type Choice, type SongQueue } from "./quizz";
import { PlaybackError, type SongPlayer } from "./song-player";

/** Give up after this many bad songs in a row, rather than load forever. */
const MAX_TIMEOUTS = 2;
const MAX_WITHOUT_CHOICES = 3;

export interface FoundSong {
	answerId: string;
	choices: Choice[];
	/** Where it started, in seconds. */
	start: number;
}

/**
 * - `autoplay`: the browser wants a click. The song stays first in the queue.
 * - `timeout`: the source does not answer.
 * - `no-choices`: nothing plays, or there are not 4 songs to choose from.
 */
export type SearchFailure = "autoplay" | "timeout" | "no-choices";

/** A playlist that is ready to be played. */
export interface LoadedPlaylist {
	player: Pick<SongPlayer, "play" | "readName" | "getName">;
	songIds: readonly string[];
	queue: SongQueue;
	isForOneArtist: boolean;
}

/**
 * Goes through the queue until a song plays. The first one is asked right away:
 * to call in a click. Null when the game was left in the meantime.
 */
export async function findNextSong(
	{ player, songIds, queue, isForOneArtist }: LoadedPlaylist,
	isLeft: () => boolean,
): Promise<FoundSong | SearchFailure | null> {
	let timeouts = 0;
	let withoutChoices = 0;

	for (const answerId of queue.search()) {
		try {
			const [choices, start] = await Promise.all([
				buildChoices(answerId, songIds, player, isForOneArtist),
				player.play(answerId),
			]);
			if (isLeft()) return null;

			if (choices) {
				queue.done(answerId);
				return { answerId, choices, start };
			}
			withoutChoices++;
			if (withoutChoices === MAX_WITHOUT_CHOICES) break;
		} catch (error) {
			if (isLeft()) return null;

			const reason = error instanceof PlaybackError ? error.reason : "refused";
			if (reason === "autoplay") return reason;
			if (reason === "timeout") {
				timeouts++;
				if (timeouts === MAX_TIMEOUTS) return reason;
			}
			// This one will not play here, try the next
		}
	}

	return "no-choices";
}
