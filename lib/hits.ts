/** Songs of an artist that a player can be expected to know. */
export const BLIND_TEST_HITS = 25;
/** More, for a battle of 32. */
export const BATTLE_HITS = 40;
/** With fewer than this, a playlist is played as it is. */
export const MIN_HITS = 10;

/**
 * The number of hits written in a URL, as many as possible if it is wrong. With
 * 0, the playlist is wanted as it is.
 */
export const readNbHits = (text: string | null) =>
	/^\d+$/.test(text ?? "") && Number(text) <= BATTLE_HITS
		? Number(text)
		: BATTLE_HITS;

/**
 * The hits of a playlist, most popular first. Songs come and go: only those
 * that are still in the playlist count.
 */
export function pickHits(
	songIds: string[],
	hits: readonly string[] | undefined,
	nbHits: number,
) {
	const playlist = new Set(songIds);
	const found = hits?.filter((id) => playlist.has(id)) ?? [];
	return found.length >= MIN_HITS ? found.slice(0, nbHits) : songIds;
}
