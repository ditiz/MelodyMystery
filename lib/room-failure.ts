/**
 * - `broken-link`: the link was cut on its way.
 * - `open-elsewhere`: another tab of this browser is in the room.
 * - `unsupported`: no direct links here, or not a secure page.
 * - `full`: the room has all its players.
 * - `no-relay`: nothing answers to introduce the players to each other.
 * - `no-direct-link`: they were introduced, but a network refuses the link.
 * - `wrong-clock`: what one says is dated too far ahead for the other.
 * - `not-found`: nobody is there.
 */
export type RoomFailure =
	| "broken-link"
	| "open-elsewhere"
	| "unsupported"
	| "full"
	| "no-relay"
	| "no-direct-link"
	| "wrong-clock"
	| "not-found";

/**
 * What went wrong last. In a full room, the links that were being made fail
 * next: the network has nothing to do with it.
 */
export const addProblem = (
	current: RoomFailure | null,
	next: RoomFailure,
): RoomFailure =>
	current === "full" && next === "no-direct-link" ? current : next;

export interface RoomSight {
	isHost: boolean;
	/** Always true for the host. */
	isHostHere: boolean;
	/** Someone has sent the game, maybe not the host. */
	hasGame: boolean;
	/** Has waited long enough for the host and the game. */
	isLate: boolean;
	/** The last thing that went wrong. It can go away. */
	problem: RoomFailure | null;
}

/** What to tell the player, if anything. */
export function findFailure({
	isHost,
	isHostHere,
	hasGame,
	isLate,
	problem,
}: RoomSight): RoomFailure | null {
	// Links also fail with those who gave up: they are told, not the host
	if (isHost) return problem === "no-relay" ? problem : null;
	if (isHostHere) return !hasGame && isLate ? "wrong-clock" : null;
	// It can be the link with another player: the host may still come
	if (problem && problem !== "no-direct-link") return problem;
	return isLate ? (problem ?? "not-found") : null;
}
