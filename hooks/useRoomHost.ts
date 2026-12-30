import { useEffect, useEffectEvent } from "react";
import { openGame, type RoomGame, removePlayer, seatPlayer } from "@/lib/room";
import type { RoomConnection } from "@/lib/room-connection";
import { readRoomMemory } from "@/lib/room-memory";

/** Only what changes something is sent to the others. */
function changeGame(
	{ game }: RoomConnection,
	change: (game: RoomGame) => RoomGame,
) {
	const current = game.get();
	const next = current && change(current);
	if (next !== current) game.set(next).catch(console.warn);
}

/**
 * Leads the game, when this browser is the host. A page that is reloaded starts
 * from the lobby again, with those who are still there.
 *
 * @param name null until the host has one.
 */
export function useRoomHost(
	connection: RoomConnection | null,
	name: string | null,
	playlistName: string,
) {
	const open = useEffectEvent((host: { id: string; name: string }) =>
		openGame(host, readRoomMemory().speakers, playlistName),
	);

	useEffect(() => {
		if (!connection?.isHost || !name) return;
		const { game, profiles, selfId } = connection;

		game.set(open({ id: selfId, name })).catch(console.warn);
		return profiles.onChange(
			(profile, { userId, removed }) =>
				changeGame(connection, (current) =>
					removed || !profile
						? removePlayer(current, userId)
						: seatPlayer(current, userId, profile.name),
				),
			{ replay: true },
		);
	}, [connection, name]);

	return {
		change: (change: (game: RoomGame) => RoomGame) => {
			if (connection?.isHost) changeGame(connection, change);
		},
	};
}
