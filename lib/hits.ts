/** Songs of an artist that a player can be expected to know. */
export const BLIND_TEST_HITS = 25;
/** More, for a battle of 32. */
export const BATTLE_HITS = 40;
/** With fewer than this, a playlist is played as it is. */
export const MIN_HITS = 10;

/** The number of hits written in a URL, as many as possible if it is wrong. */
export function readNbHits(text: string | null) {
	const nbHits = Number(text);
	return Number.isInteger(nbHits) && nbHits > 0 && nbHits <= BATTLE_HITS
		? nbHits
		: BATTLE_HITS;
}
