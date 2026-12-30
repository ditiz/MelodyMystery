import { useEffect, useEffectEvent, useState } from "react";
import type { SearchFailure } from "@/lib/next-song";
import { openGame, type RoomPlaylist } from "@/lib/room";
import type { RoomConnection } from "@/lib/room-connection";
import { readRoomMemory } from "@/lib/room-memory";
import { createReferee, type Referee } from "@/lib/room-referee";
import type { RoomMusic } from "./useRoomMusic";

/**
 * Leads the games, when this browser is the host. A page that is reloaded starts
 * from the lobby again, with those who are still there.
 *
 * @param name null until the host has one.
 * @param playlist the first one to play.
 */
export function useRoomHost(
	connection: RoomConnection | null,
	name: string | null,
	playlist: RoomPlaylist,
	findSong: RoomMusic["findSong"],
) {
	const [referee, setReferee] = useState<Referee | null>(null);
	const [trouble, setTrouble] = useState<SearchFailure | null>(null);

	const open = useEffectEvent((id: string, name: string) =>
		openGame({ id, name }, readRoomMemory().speakers, playlist),
	);
	const find = useEffectEvent(findSong);

	useEffect(() => {
		if (!connection?.isHost || !name) return;
		const { game, profiles, answers, selfId } = connection;

		const referee = createReferee(open(selfId, name), {
			send: (next) => game.set(next).catch(console.warn),
			findSong: (isOutdated) => find(isOutdated),
			onTrouble: setTrouble,
		});
		const offs = [
			profiles.onChange(
				(profile, { userId, removed }) =>
					removed || !profile
						? referee.leave(userId)
						: referee.seat(userId, profile.name),
				{ replay: true },
			),
			answers.onChange((answer, { userId, removed }) => {
				if (answer && !removed) referee.answer(userId, answer);
			}),
		];
		setReferee(referee);

		return () => {
			for (const off of offs) off();
			setReferee(null);
		};
	}, [connection, name]);

	return {
		/** Null for the others, and until the host has a name. */
		referee,
		/** Why no song plays. */
		trouble,
	};
}
