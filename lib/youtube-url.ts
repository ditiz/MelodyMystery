const PLAYLIST_ID = /^[\w-]{10,}$/;

/**
 * Read a playlist id from what people actually paste: a bare id, or any YouTube
 * link carrying a `list` parameter (watch, playlist, youtu.be, music, share
 * links with `&si=`...). Returns null when there is no usable id.
 */
export function parsePlaylistId(input: string): string | null {
	const value = input.trim();
	if (PLAYLIST_ID.test(value)) return value;

	const url = URL.parse(value.includes("://") ? value : `https://${value}`);
	const id = url?.searchParams.get("list");

	return id && PLAYLIST_ID.test(id) ? id : null;
}
