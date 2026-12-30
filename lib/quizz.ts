import type { SongPlayer } from "./song-player";
import { artistKey, type SongName, squash } from "./song-title";

export interface Choice {
	id: string;
	name: SongName;
}

/** What is left of a round once it has been played. */
export interface RoundResult {
	/** The song that was playing. */
	name: SongName;
	correct: boolean;
	points: number;
}

export const NB_CHOICES = 4;
export const MAX_POINTS = 100;
/** Songs to try before an artist can be there twice. */
const MAX_TRIES = 12;

/** Seconds of music a player should get before the video runs out. */
const MIN_CLIP = 30;
const START_MIN = 45;
const START_MAX = 90;

const randomBetween = (min: number, max: number) =>
	Math.floor(Math.random() * (max - min + 1)) + min;

export function shuffle<T>(items: readonly T[]): T[] {
	const result = [...items];
	for (let i = result.length - 1; i > 0; i--) {
		const j = randomBetween(0, i);
		[result[i], result[j]] = [result[j], result[i]];
	}
	return result;
}

/** Songs in random order, around and around. */
export function createSongQueue(songIds: readonly string[]) {
	let queue = shuffle(songIds);
	let lastDone: string | undefined;

	return {
		/**
		 * The songs to try until one plays, each one once. The one where the search
		 * stops stays first, unless it is done.
		 */
		*search() {
			const tried = new Set<string>();

			while (true) {
				if (queue.length === 0) {
					queue = shuffle(songIds.filter((id) => !tried.has(id)));
					// Not the song that was just heard, if there is another one
					if (queue[0] === lastDone) queue.push(...queue.splice(0, 1));
				}
				const [songId] = queue;
				if (!songId) return;

				tried.add(songId);
				yield songId;
				queue.shift();
			}
		},

		/** This one was heard: it only comes back after all the others. */
		done(songId: string) {
			queue = queue.filter((id) => id !== songId);
			lastDone = songId;
		},
	};
}

export type SongQueue = ReturnType<typeof createSongQueue>;

/**
 * Where to start in a video. Past the intro when the length allows it (or is
 * not known yet), otherwise anywhere that leaves enough music to guess from.
 */
export function pickStart(duration?: number) {
	if (!duration || duration >= START_MAX + MIN_CLIP) {
		return randomBetween(START_MIN, START_MAX);
	}
	return randomBetween(0, Math.max(0, Math.floor(duration) - MIN_CLIP));
}

export const hasEnoughLeft = (position: number, duration: number) =>
	duration - position >= MIN_CLIP;

/** 100 points, minus one per second spent listening. */
export const scoreFor = (elapsedMs: number) =>
	Math.max(0, Math.round(MAX_POINTS - elapsedMs / 1000));

const ROUNDS_STEP = 5;

/** The next multiple of 5 in a direction, and never less than one round. */
export const stepRounds = (nbRound: number, direction: 1 | -1) =>
	direction === 1
		? (Math.floor(nbRound / ROUNDS_STEP) + 1) * ROUNDS_STEP
		: Math.max(1, (Math.ceil(nbRound / ROUNDS_STEP) - 1) * ROUNDS_STEP);

/** What the player reads on a button. */
const labelOf = ({ artist, song, note }: SongName) =>
	[artist, song, note].map(squash).join("/");

/** "(Official Video)" and the like only show when they tell two songs apart. */
const tellApart = (choices: Choice[]) =>
	choices.map(({ id, name }) => {
		const hasTwin = choices.some(
			(other) => other.id !== id && labelOf(other.name) === labelOf(name),
		);
		const note = `${name.note} ${name.noise}`.trim();
		return { id, name: hasTwin ? { ...name, note } : name };
	});

/**
 * The answer plus three other songs of the playlist, in random order. Songs
 * whose name is unknown or already on screen are passed over, and those of an
 * artist already on screen only come when there is nobody else, unless the
 * playlist is made for one artist. Returns null when the playlist cannot fill
 * the four buttons.
 */
export async function buildChoices(
	answerId: string,
	playlist: readonly string[],
	{ readName, getName }: Pick<SongPlayer, "readName" | "getName">,
	isForOneArtist = false,
): Promise<Choice[] | null> {
	const others = shuffle(playlist.filter((id) => id !== answerId));
	const choices: Choice[] = [];
	const artists = new Set<string>();
	const repeats: string[] = [];

	const isOnScreen = (name: SongName) =>
		choices.some(
			(choice) =>
				labelOf(choice.name) === labelOf(name) &&
				squash(choice.name.noise) === squash(name.noise),
		);
	const isRepeat = ({ artist }: SongName) => artists.has(artistKey(artist));

	const show = (id: string, read: SongName, name: SongName) => {
		choices.push({ id, name });
		// Apple may have changed the name of the artist: know them by both
		for (const { artist } of [read, name]) {
			const key = artistKey(artist);
			if (key) artists.add(key);
		}
	};

	const fill = async (ids: string[], canRepeat: boolean) => {
		while (choices.length < NB_CHOICES && ids.length > 0) {
			const batch = ids.splice(0, NB_CHOICES - choices.length);
			const songs = await Promise.all(
				batch.map(async (id) => {
					const read = await readName(id);
					// Do not ask Apple about a song that will not be shown
					const isOut = !read || (!canRepeat && isRepeat(read));
					return { id, read, name: isOut ? read : await getName(id) };
				}),
			);

			for (const { id, read, name } of songs) {
				if (!read || !name) continue;
				if (!canRepeat && (isRepeat(read) || isRepeat(name))) repeats.push(id);
				else if (!isOnScreen(name)) show(id, read, name);
			}
		}
	};

	const [read, answer] = await Promise.all([
		readName(answerId),
		getName(answerId),
	]);
	if (!read || !answer) return null;
	show(answerId, read, answer);

	// There, guests would fill every wrong answer and give the right one away
	if (!isForOneArtist) await fill(others.splice(0, MAX_TRIES), false);
	await fill([...repeats, ...others], true);

	return choices.length === NB_CHOICES ? shuffle(tellApart(choices)) : null;
}
