import { hasEnoughLeft, pickStart } from "./quizz";

const API_URL = "https://www.youtube.com/iframe_api";
const PLAYLIST_TIMEOUT = 10_000;
const PLAY_TIMEOUT = 15_000;
/** YouTube sometimes never sends data far into a video, but does near its start. */
const STALL_TIMEOUT = 6_000;
const STALL_START = 10;

/**
 * - `refused`: this video cannot be played here (removed, private, or the owner
 *   blocks embedding). Another one may work.
 * - `autoplay`: the browser wants a click before it lets sound out.
 * - `timeout`: YouTube accepted the video but never started it.
 */
export type PlaybackFailure = "refused" | "autoplay" | "timeout";

export class PlaybackError extends Error {
	constructor(readonly reason: PlaybackFailure) {
		super(`Playback failed: ${reason}`);
	}
}

declare global {
	interface Window {
		onYouTubeIframeAPIReady?: () => void;
	}
}

export interface SongPlayer {
	/** Ids of the playable playlist entries. YouTube returns 200 at most. */
	loadPlaylist: (playlistId: string) => Promise<string[]>;
	/** Resolves once the song is audible, rejects with a PlaybackError. */
	play: (videoId: string) => Promise<void>;
	setVolume: (volume: number) => void;
	destroy: () => void;
}

let api: Promise<typeof YT> | undefined;

function loadApi() {
	api ??= new Promise<typeof YT>((resolve, reject) => {
		if (window.YT?.Player) {
			resolve(window.YT);
			return;
		}

		window.onYouTubeIframeAPIReady = () => resolve(window.YT);

		const script = document.createElement("script");
		script.src = API_URL;
		script.onerror = () => {
			script.remove();
			api = undefined;
			reject(new Error("Could not load the YouTube player"));
		};
		document.head.append(script);
	});

	return api;
}

/** One pending call to the player, settled by whichever event comes first. */
function createPending<T>(ms: number, timeoutError: () => Error) {
	const { promise, resolve, reject } = Promise.withResolvers<T>();
	const timer = setTimeout(() => reject(timeoutError()), ms);
	const clear = () => clearTimeout(timer);
	promise.then(clear, clear);
	return { promise, resolve, reject };
}

/**
 * Plays one song at a time in a YouTube iframe. The playlist is only used to
 * list its videos: the caller decides what plays, YouTube never moves on by
 * itself.
 */
export async function createSongPlayer(
	container: HTMLElement,
): Promise<SongPlayer> {
	const { Player, PlayerState } = await loadApi();

	let song:
		| (ReturnType<typeof createPending<void>> & { videoId: string })
		| undefined;
	let playlist: ReturnType<typeof createPending<string[]>> | undefined;

	const failSong = (reason: PlaybackFailure) => {
		song?.reject(new PlaybackError(reason));
		song = undefined;
	};

	// The API replaces this element, so it must not be one React manages
	const target = document.createElement("div");
	container.append(target);

	const player = await new Promise<YT.Player>((resolve) => {
		new Player(target, {
			// 200x200 is the smallest size YouTube supports
			width: 356,
			height: 200,
			playerVars: { playsinline: 1, disablekb: 1 },
			events: {
				onReady: (e) => resolve(e.target),
				onAutoplayBlocked: () => failSong("autoplay"),
				onError: () => {
					playlist?.reject(new Error("Playlist not found or private"));
					playlist = undefined;
					failSong("refused");
				},
				onStateChange: ({ data: state, target: p }) => {
					if (state === PlayerState.CUED && playlist) {
						playlist.resolve(p.getPlaylist() ?? []);
						playlist = undefined;
					}

					if (
						state === PlayerState.PLAYING &&
						song &&
						p.getVideoUrl().includes(song.videoId)
					) {
						// The length is only known now: leave enough music to guess from
						const duration = p.getDuration();
						if (!hasEnoughLeft(p.getCurrentTime(), duration)) {
							p.seekTo(pickStart(duration), true);
						}
						song.resolve();
						song = undefined;
					}

					// Nobody answered before the end: play the same song again
					if (state === PlayerState.ENDED && !song) {
						p.seekTo(0, true);
						p.playVideo();
					}
				},
			},
		});
	});

	return {
		loadPlaylist(playlistId) {
			playlist = createPending<string[]>(
				PLAYLIST_TIMEOUT,
				() => new Error("Playlist not found or private"),
			);
			player.cuePlaylist({ listType: "playlist", list: playlistId });
			return playlist.promise;
		},
		play(videoId) {
			failSong("refused");
			const current = {
				videoId,
				...createPending<void>(
					PLAY_TIMEOUT,
					() => new PlaybackError("timeout"),
				),
			};
			song = current;
			player.loadVideoById({ videoId, startSeconds: pickStart() });

			const stall = setTimeout(() => {
				if (song === current) {
					player.loadVideoById({ videoId, startSeconds: STALL_START });
				}
			}, STALL_TIMEOUT);
			const clear = () => clearTimeout(stall);
			current.promise.then(clear, clear);

			return current.promise;
		},
		setVolume: (volume) => player.setVolume(volume),
		destroy() {
			failSong("refused");
			player.destroy();
		},
	};
}
