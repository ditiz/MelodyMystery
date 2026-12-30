import { useEffect, useState, useSyncExternalStore } from "react";
import {
	connectRoom,
	type RoomConnection,
	RoomFailed,
	type RoomFailure,
	type RoomTarget,
} from "@/lib/room-connection";

const LOOKING_TIMEOUT = 20_000;

const NOTHING_TO_HEAR = () => () => {};

/** True once something has been waited for that long. */
export function useIsLate(isWaiting: boolean, delay: number) {
	const [isLate, setIsLate] = useState(false);

	useEffect(() => {
		if (!isWaiting) return;
		const timer = setTimeout(() => setIsLate(true), delay);
		return () => {
			clearTimeout(timer);
			setIsLate(false);
		};
	}, [isWaiting, delay]);

	return isLate;
}

/**
 * The room, for as long as the page is open. To try again, reload the page.
 *
 * @param target must stay the same object from one render to the next.
 */
export function useRoomConnection(target: RoomTarget) {
	const [connection, setConnection] = useState<RoomConnection | null>(null);
	const [problem, setProblem] = useState<RoomFailure | null>(null);

	useEffect(() => {
		const life = new AbortController();
		connectRoom(target, life.signal, setProblem).then(
			setConnection,
			(error: unknown) => {
				if (life.signal.aborted) return;
				console.warn(error);
				setProblem(error instanceof RoomFailed ? error.reason : "unsupported");
			},
		);
		return () => {
			life.abort();
			setConnection(null);
		};
	}, [target]);

	// Someone got through: what went wrong before is over
	useEffect(() => connection?.onPresence(() => setProblem(null)), [connection]);

	const game = useSyncExternalStore(
		connection?.game.onChange ?? NOTHING_TO_HEAR,
		() => connection?.game.get() ?? null,
		() => null,
	);
	const isHostHere = useSyncExternalStore(
		connection?.onPresence ?? NOTHING_TO_HEAR,
		() =>
			!!connection &&
			(connection.isHost || connection.isHere(connection.hostId)),
		() => false,
	);

	const isLate = useIsLate(!isHostHere || !game, LOOKING_TIMEOUT);

	const findFailure = (): RoomFailure | null => {
		if (!connection || connection.isHost) return problem;
		if (isHostHere) return !game && isLate ? "wrong-clock" : null;
		// It can be the link with another player: the host may still come
		if (problem && problem !== "no-direct-link") return problem;
		return isLate ? (problem ?? "not-found") : null;
	};

	return {
		connection,
		/** The last one received: the host may be gone. */
		game,
		isHostHere,
		/** What to tell the player. It goes away if the others are reached. */
		failure: findFailure(),
	};
}
