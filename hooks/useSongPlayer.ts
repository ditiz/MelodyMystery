import { useSetAtom } from "jotai";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useEffectEvent, useRef } from "react";
import { createDeezerPlayer } from "@/lib/deezer-player";
import type { PlaylistRef } from "@/lib/music-source";
import type { SongPlayer } from "@/lib/song-player";
import { createYoutubePlayer } from "@/lib/youtube-player";
import { errorsAtom } from "@/state/music-quizz";

export const DEFAULT_VOLUME = 50;

const CREATE_PLAYER = {
	youtube: createYoutubePlayer,
	deezer: createDeezerPlayer,
};

/**
 * The player of a playlist, for as long as the page is open. When something
 * fails before the game, or `quit` is called, the home page says why.
 *
 * @param playlist null when this device plays nothing.
 * @param nbHits how many to play when it is a preset made for one artist.
 * @param onLoaded gets the songs, each one once. Check that `playerRef` still
 * holds the player after waiting for something: the page may have been left.
 * @param onFailed to stay on the page when something fails before the game.
 */
export function useSongPlayer(
	playlist: PlaylistRef | null,
	nbHits: number,
	onLoaded: (player: SongPlayer, songIds: string[]) => void | Promise<void>,
	onFailed?: (message: string) => void,
) {
	const { source, id } = playlist ?? {};
	const router = useRouter();
	const setErrors = useSetAtom(errorsAtom);
	const containerRef = useRef<HTMLDivElement>(null);
	const playerRef = useRef<SongPlayer>(null);
	const volumeRef = useRef(DEFAULT_VOLUME);
	const handleLoaded = useEffectEvent(onLoaded);

	const quit = useCallback(
		(message: string) => {
			setErrors([{ type: "destructive", message }]);
			router.push("/");
		},
		[router, setErrors],
	);

	const handleFailed = useEffectEvent(onFailed ?? quit);

	useEffect(() => {
		const container = containerRef.current;
		if (!container || !source || !id) return;

		let left = false;
		let player: SongPlayer | undefined;

		const setup = async () => {
			player = await CREATE_PLAYER[source](container);
			if (left) {
				player.destroy();
				return;
			}

			player.setVolume(volumeRef.current);
			const ids = [...new Set(await player.loadPlaylist(id, nbHits))];
			if (left) return;

			playerRef.current = player;
			await handleLoaded(player, ids);
		};

		setErrors([]);
		setup().catch((error: Error) => {
			if (!left) handleFailed(error.message);
		});

		return () => {
			left = true;
			playerRef.current = null;
			player?.destroy();
			container.replaceChildren();
		};
	}, [source, id, nbHits, setErrors]);

	return {
		/** Where the player can draw what it needs. */
		containerRef,
		/** Null until the playlist is loaded, and once the page is left. */
		playerRef,
		quit,
		setVolume(volume: number) {
			volumeRef.current = volume;
			playerRef.current?.setVolume(volume);
		},
	};
}
