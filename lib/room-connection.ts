import type { Room, RoomError, SharedState, UserState } from "trystero";
import {
	isProfile,
	isRoomAnswer,
	MAX_PLAYERS,
	type Profile,
	type RoomAnswer,
	type RoomGame,
} from "./room";
import type { RoomFailure } from "./room-failure";
import { hostOf } from "./room-link";

/**
 * Change the number with the shape of `RoomGame`: a page that was opened before
 * would not understand the new one. They no longer meet.
 */
const APP_ID = "melody-mystery.vercel.app/rooms/2";
/**
 * Public relays, the same ones for everybody. Some of them are always down: with
 * the 5 Trystero uses by itself, 2 were when this was written.
 */
const NB_RELAYS = 8;
/** A page that is reloaded can hold its room for a moment. */
const LOCK_TIMEOUT = 3_000;

export class RoomFailed extends Error {
	constructor(readonly reason: RoomFailure) {
		super(`Room failed: ${reason}`);
	}
}

/** A room that exists, or the name of the one to open. */
export type RoomTarget = { roomId: string } | { newRoom: string };

/** What this browser knows of a room, and says to it. */
export interface RoomConnection {
	roomId: string;
	selfId: string;
	hostId: string;
	isHost: boolean;
	/** Null until the host is reached. Only the host can write it. */
	game: SharedState<RoomGame | null>;
	/** One for each player: they can only write theirs. */
	profiles: UserState<Profile | null>;
	/** The last one of each player. */
	answers: UserState<RoomAnswer | null>;
	/** The others only, whether they play or are still at the door. */
	isHere: (userId: string) => boolean;
	onPresence: (handler: () => void) => () => void;
}

const PROBLEMS: Partial<Record<RoomError["code"], RoomFailure>> = {
	"room-full": "full",
	"relay-failed": "no-relay",
	"peer-connect-failed": "no-direct-link",
	"identity-failed": "unsupported",
	"plugin-failed": "unsupported",
};

const isSupported = () =>
	window.isSecureContext && "RTCPeerConnection" in window;

/**
 * One tab at a time: Trystero takes two tabs of a browser for the same person,
 * and two tabs of the host would both lead the game. Freed with the page.
 */
function holdRoom(roomId: string, signal: AbortSignal) {
	const { promise, resolve, reject } = Promise.withResolvers<() => void>();
	const held = Promise.withResolvers<void>();
	const timeout = AbortSignal.timeout(LOCK_TIMEOUT);

	navigator.locks
		.request(
			`room ${roomId}`,
			{ signal: AbortSignal.any([signal, timeout]) },
			() => {
				resolve(held.resolve);
				return held.promise;
			},
		)
		.catch((error) =>
			reject(timeout.aborted ? new RoomFailed("open-elsewhere") : error),
		);
	return promise;
}

/**
 * The rooms this page has left. Relays repeat the last seconds to a page that
 * comes back: it would answer the calls it got the first time, and miss the new
 * ones for 15 seconds or more. After a reload it has another address.
 */
const leftRooms = new Set<string>();

/**
 * Opens or joins a room, until `signal` is aborted. Rejects with a `RoomFailed`
 * when it cannot work at all. `onProblem` gets what can still go away: Trystero
 * goes on looking for the others. Reloads the page to come back to a room.
 */
export async function connectRoom(
	target: RoomTarget,
	signal: AbortSignal,
	onProblem: (failure: RoomFailure) => void,
): Promise<RoomConnection> {
	if (!isSupported()) throw new RoomFailed("unsupported");
	if ("roomId" in target && leftRooms.has(target.roomId)) {
		window.location.reload();
		return new Promise(() => {});
	}

	const { joinRoom, roles } = await import("trystero").catch(() => {
		throw new RoomFailed("no-relay");
	});
	signal.throwIfAborted();

	let room: Room | undefined;
	let roomId = "roomId" in target ? target.roomId : target.newRoom;
	const left = Promise.withResolvers<void>();
	signal.addEventListener("abort", () => {
		if (room) leftRooms.add(roomId);
		Promise.resolve(room?.leave()).catch(console.warn).then(left.resolve);
	});
	const hold = async () => {
		const release = await holdRoom(roomId, signal);
		left.promise.then(release);
		signal.throwIfAborted();
	};

	const config = {
		appId: APP_ID,
		maxUsers: MAX_PLAYERS,
		relayConfig: { redundancy: NB_RELAYS, warnOnRelayFailure: false },
	};
	if ("roomId" in target) {
		await hold();
		room = joinRoom({ ...config, use: [roles()] }, roomId);
	} else {
		const use = [roles({ selfAsAdmin: true })];
		room = joinRoom({ ...config, use }, roomId);
	}
	const { getUsers, onUserJoin, onUserLeave } = room;

	const game = room.makeState<RoomGame>("game");
	const profiles = room.makeUserState<Profile>("profile", null, {
		validate: (profile) => profile === null || isProfile(profile),
	});
	const answers = room.makeUserState<RoomAnswer>("answer", null, {
		validate: (answer) => answer === null || isRoomAnswer(answer),
	});

	const isHere = (userId: string) => userId in getUsers();
	room.onError(({ code, message }) => {
		const failure = PROBLEMS[code];
		if (!failure) console.warn(`Room: ${message}`);
		// Those inside also hear about it when someone else cannot get in
		else if (failure === "no-relay" || !isHere(hostOf(roomId)))
			onProblem(failure);
	});

	const self = await room.getSelf().catch(() => {
		throw new RoomFailed("unsupported");
	});
	signal.throwIfAborted();
	// Only known now, and nobody else can have it yet
	roomId = self.roomId;
	if ("newRoom" in target) await hold();

	return {
		roomId,
		selfId: self.userId,
		hostId: hostOf(roomId),
		isHost: self.isAdmin,
		game,
		profiles,
		answers,
		isHere,
		onPresence(handler) {
			const offs = [onUserJoin(handler), onUserLeave(handler)];
			return () => {
				for (const off of offs) off();
			};
		},
	};
}
