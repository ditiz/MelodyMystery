export const PLAYLIST_HISTORY = "playlist_history";
export const ROOM_MEMORY = "room_memory";

/**
 * Playing with friends is not finished: in production, only those who add
 * `?room=new` to the address of a blind test find it.
 */
export const SHOWS_ROOMS =
	process.env.NODE_ENV === "development" ||
	process.env.NEXT_PUBLIC_ROOMS === "1";
