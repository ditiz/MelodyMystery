export interface Choice {
	id: string;
	title: string;
}

/** What is left of a round once it has been played. */
export interface RoundResult {
	/** Title of the song that was playing. */
	title: string;
	correct: boolean;
	points: number;
}

export const NB_CHOICES = 4;
export const MAX_POINTS = 100;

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

/**
 * The answer plus three other songs of the playlist, in random order. Songs
 * whose title is unknown or already on screen are passed over. Returns null
 * when the playlist cannot fill the four buttons.
 */
export async function buildChoices(
	answerId: string,
	playlist: readonly string[],
	getTitle: (id: string) => Promise<string | null>,
): Promise<Choice[] | null> {
	const others = shuffle(playlist.filter((id) => id !== answerId));
	const answerTitle = await getTitle(answerId);
	if (!answerTitle) return null;

	const choices: Choice[] = [{ id: answerId, title: answerTitle }];

	while (choices.length < NB_CHOICES && others.length > 0) {
		const batch = others.splice(0, NB_CHOICES - choices.length);
		const titles = await Promise.all(batch.map(getTitle));

		batch.forEach((id, i) => {
			const title = titles[i];
			if (title && !choices.some((c) => c.title === title)) {
				choices.push({ id, title });
			}
		});
	}

	return choices.length === NB_CHOICES ? shuffle(choices) : null;
}
