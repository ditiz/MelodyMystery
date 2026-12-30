import { createPending } from "./pending";

/** A video that plays does it in about a second. */
const CHECK_TIMEOUT = 6_000;

interface CheckerEvents {
	/** With the address of the video. */
	onPlaying: (url: string) => void;
	onError: () => void;
}

/** Opens a second player, which calls back when a video starts or fails. */
type OpenPlayer = (events: CheckerEvents) => Promise<
	Pick<YT.Player, "mute" | "stopVideo" | "destroy"> & {
		loadVideoById: (videoId: string) => void;
	}
>;

/**
 * Tells which videos can be played here, by playing them without a sound: it is
 * the only way to know. Takes them one at a time, and leaves the player people
 * listen to alone.
 */
export function createYoutubeChecker(
	open: OpenPlayer,
	timeout = CHECK_TIMEOUT,
) {
	const answers = new Map<string, Promise<boolean>>();
	let player: ReturnType<OpenPlayer> | undefined;
	let pending: ReturnType<typeof createPending<void>> | undefined;
	let last: Promise<unknown> = Promise.resolve();
	let isClosed = false;

	const refuse = () => pending?.reject(new Error("Cannot be played"));

	let current = "";

	const accept = (url: string) => {
		// The last video may still have something to say
		if (url.includes(current)) pending?.resolve();
	};

	const check = async (videoId: string) => {
		if (isClosed) return false;
		player ??= open({ onPlaying: accept, onError: refuse });
		const opened = await player;
		if (isClosed) return false;

		current = videoId;
		pending = createPending<void>(timeout, () => new Error("Too long"));
		// Browsers let a silent video start without a click
		opened.mute();
		opened.loadVideoById(videoId);
		try {
			await pending.promise;
			return true;
		} catch {
			return false;
		} finally {
			pending = undefined;
			if (!isClosed) opened.stopVideo();
		}
	};

	return {
		canPlay(videoId: string) {
			let answer = answers.get(videoId);
			if (!answer) {
				answer = last.then(() => check(videoId));
				last = answer;
				answers.set(videoId, answer);
			}
			return answer;
		},

		destroy() {
			isClosed = true;
			refuse();
			player?.then((opened) => opened.destroy());
		},
	};
}
