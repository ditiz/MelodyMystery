import { useEffect, useRef, useState } from "react";
import { BLIND_TEST_HITS } from "@/lib/hits";
import { type PlaylistRef, playlistPath } from "@/lib/music-source";
import { findNextSong, type LoadedPlaylist } from "@/lib/next-song";
import { isForOneArtist } from "@/lib/playlist-presets";
import { createSongQueue } from "@/lib/quizz";
import type { RoomSong } from "@/lib/room";
import { PlaybackError, type SongPlayer } from "@/lib/song-player";
import { DEFAULT_VOLUME, useSongPlayer } from "./useSongPlayer";

/**
 * What this device plays in a room. The same playlist goes on from one game to
 * the next: no song comes back before all the others.
 *
 * @param playlist null when another device plays the music.
 */
export function useRoomMusic(playlist: PlaylistRef | null) {
	const loadedRef = useRef<LoadedPlaylist>(null);
	const unlockedRef = useRef<SongPlayer>(null);
	const [volume, setVolume] = useState(DEFAULT_VOLUME);

	const path = playlist && playlistPath(playlist);
	const [loaded, setLoaded] = useState<{
		path: string | null;
		error: string | null;
	}>();
	const current = loaded?.path === path ? loaded : undefined;

	const player = useSongPlayer(
		playlist,
		BLIND_TEST_HITS,
		(player, songIds) => {
			if (!playlist) return;
			loadedRef.current = {
				player,
				songIds,
				queue: createSongQueue(songIds),
				isForOneArtist: isForOneArtist(playlist),
			};
			setLoaded({ path, error: null });
		},
		(error) => setLoaded({ path, error }),
	);
	const { playerRef } = player;

	// The same playlist can come back later: it has to be loaded again
	// biome-ignore lint/correctness/useExhaustiveDependencies: each playlist has its player
	useEffect(() => () => setLoaded(undefined), [path]);

	return {
		containerRef: player.containerRef,
		/** False while the playlist is loading. */
		isReady: !!playlist && current?.error === null,
		/** Why this device cannot play it. */
		error: current?.error ?? null,

		volume,
		setVolume(volume: number) {
			setVolume(volume);
			player.setVolume(volume);
		},

		/** For the host: the next song, already playing. */
		async findSong(isOutdated: () => boolean) {
			const loaded = loadedRef.current;
			const isLeft = () => isOutdated() || playerRef.current !== loaded?.player;
			return loaded && !isLeft() ? findNextSong(loaded, isLeft) : null;
		},
		/** For the others: the song of the host. */
		async play({ id, start }: RoomSong) {
			if (!playerRef.current) throw new PlaybackError("refused");
			await playerRef.current.play(id, start);
		},
		stop: () => playerRef.current?.stop(),
		/** To call in a click: the next songs will come without one. */
		unlock() {
			const player = playerRef.current;
			if (!player || unlockedRef.current === player) return;
			unlockedRef.current = player;
			player.unlock();
		},
	};
}

export type RoomMusic = ReturnType<typeof useRoomMusic>;
