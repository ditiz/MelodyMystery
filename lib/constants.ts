export const PLAYLIST_HISTORY = "playlist_history";
export const ROOM_MEMORY = "room_memory";

/** Playing with friends is not finished: the production site does not show it. */
export const HAS_ROOMS =
	process.env.NODE_ENV === "development" ||
	process.env.NEXT_PUBLIC_ROOMS === "1";
