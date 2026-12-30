import youtubeHits from "@/data/youtube-hits.json";
import { pickHits } from "./hits";
import { createPending } from "./pending";
import { hasEnoughLeft, pickStart } from "./quizz";
import {
	PlaybackError,
	type PlaybackFailure,
	type SongPlayer,
} from "./song-player";
import { createYoutubeChecker } from "./youtube-checker";
import { getVideoName, readVideoName } from "./youtube-names";

const API_URL = "https://www.youtube.com/iframe_api";
const PLAYLIST_TIMEOUT = 10_000;
const PLAY_TIMEOUT = 15_000;
/** YouTube sometimes never sends data far into a video, but does near its start. */
const STALL_TIMEOUT = 6_000;
const STALL_START = 10;

declare global {
	interface Window {
		onYouTubeIframeAPIReady?: () => void;
	}
}

/** Most viewed videos of the presets made for one artist. */
const HITS: Record<string, string[] | undefined> = youtubeHits;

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

/**
 * Plays one song at a time in a YouTube iframe. The playlist is only used to
 * list its videos, 200 at most: the caller decides what plays, YouTube never
 * moves on by itself.
 */
export async function createYoutubePlayer(
	container: HTMLElement,
): Promise<SongPlayer> {
	const { Player, PlayerState } = await loadApi();

	let song:
		| (ReturnType<typeof createPending<number>> & { videoId: string })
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
						let start = p.getCurrentTime();
						if (!hasEnoughLeft(start, duration)) {
							start = pickStart(duration);
							p.seekTo(start, true);
						}
						song.resolve(Math.floor(start));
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

	const checker = createYoutubeChecker(({ onPlaying, onError }) => {
		const target = document.createElement("div");
		container.append(target);

		return new Promise<YT.Player>((resolve) => {
			new Player(target, {
				width: 356,
				height: 200,
				playerVars: { playsinline: 1, disablekb: 1 },
				events: {
					onReady: (e) => resolve(e.target),
					onAutoplayBlocked: onError,
					onError,
					onStateChange: ({ data: state, target: p }) => {
						if (state === PlayerState.PLAYING) onPlaying(p.getVideoUrl());
					},
				},
			});
		});
	});

	return {
		async loadPlaylist(playlistId, nbHits) {
			playlist = createPending<string[]>(
				PLAYLIST_TIMEOUT,
				() => new Error("Playlist not found or private"),
			);
			player.cuePlaylist({ listType: "playlist", list: playlistId });
			return pickHits(await playlist.promise, HITS[playlistId], nbHits);
		},
		// YouTube starts on its playlist, and is stopped before it has any sound
		unlock() {
			player.playVideo();
			player.stopVideo();
		},
		play(videoId, start = pickStart()) {
			failSong("refused");
			const current = {
				videoId,
				...createPending<number>(
					PLAY_TIMEOUT,
					() => new PlaybackError("timeout"),
				),
			};
			song = current;
			player.loadVideoById({ videoId, startSeconds: start });

			const stall = setTimeout(() => {
				if (song === current) {
					player.loadVideoById({ videoId, startSeconds: STALL_START });
				}
			}, STALL_TIMEOUT);
			const clear = () => clearTimeout(stall);
			current.promise.then(clear, clear);

			return current.promise;
		},
		stop() {
			failSong("refused");
			player.stopVideo();
		},
		readName: readVideoName,
		getName: getVideoName,
		canPlay: checker.canPlay,
		setVolume: (volume) => player.setVolume(volume),
		destroy() {
			failSong("refused");
			checker.destroy();
			player.destroy();
		},
	};
}
