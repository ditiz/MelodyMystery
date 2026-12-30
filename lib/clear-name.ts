import { findStoreName } from "./apple-names";
import { isLatin, toLatin } from "./latin";
import { type SongName, squash } from "./song-title";

/**
 * Completes a name that has no artist or is not in Latin letters. Most names
 * need nothing, and are returned as they are.
 *
 * @param heard everything the source says about the song, to check that a name
 * found elsewhere is the right one
 */
export async function clearName(
	name: SongName,
	heard = `${name.artist} ${name.song}`,
): Promise<SongName> {
	if (name.artist && isLatin(name.artist + name.song)) return name;

	const found = await findStoreName(name, heard);
	const artist = toLatin(found?.artist ?? name.artist);
	const song = toLatin(found?.song ?? name.song);

	const replaced = [
		artist !== name.artist && name.artist,
		song !== name.song && name.song,
	].filter((text) => text && !isLatin(text));

	// "Demon Slayer" is what the player knows "Gurenge" from
	const isOtherSong =
		found &&
		!name.artist &&
		isLatin(name.song) &&
		!squash(name.song).includes(squash(found.song));
	const note = isOtherSong ? `(${name.song}) ${name.note}`.trim() : name.note;

	return {
		...name,
		artist,
		song,
		note,
		original: replaced.join(" – ") || name.original,
	};
}
