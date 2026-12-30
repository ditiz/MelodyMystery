export interface SongTitle {
	/** Empty when the title does not say. */
	artist: string;
	song: string;
	/** "(Official Video)", "[HD]"... Kept, two choices may only differ there. */
	note: string;
}

const SEPARATOR = /\s+[-–—]\s+/;
const NOTES = /(?:\s*(?:\([^()]*\)|\[[^[\]]*\]))+$/;

/** Reads "Artist - Song (Note)", which is how most titles are written. */
export function splitTitle(title: string): SongTitle {
	const separator = title.match(SEPARATOR);
	const [artist, rest] = separator?.index
		? [
				title.slice(0, separator.index),
				title.slice(separator.index + separator[0].length),
			]
		: ["", title];

	const note = rest.match(NOTES)?.[0] ?? "";
	const song = rest.slice(0, rest.length - note.length);

	return song
		? { artist, song, note: note.trim() }
		: { artist, song: rest, note: "" };
}
