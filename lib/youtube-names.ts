import { clearName } from "./clear-name";
import { readTitle, type SongName } from "./song-title";

const names = new Map<string, Promise<SongName | null>>();

async function fetchName(videoId: string): Promise<SongName | null> {
	const url = new URL("https://www.youtube.com/oembed");
	url.searchParams.set("format", "json");
	url.searchParams.set("url", `https://www.youtube.com/watch?v=${videoId}`);

	try {
		const response = await fetch(url);
		if (!response.ok) return null;

		const { title, author_name: channel = "" } = (await response.json()) as {
			title?: string;
			author_name?: string;
		};
		if (!title) return null;
		return clearName(readTitle(title, channel), `${title} ${channel}`);
	} catch {
		// Offline or blocked: do not remember it, the next call may work
		names.delete(videoId);
		return null;
	}
}

/** Name of the song of a video, or null when YouTube does not give a title. */
export function getVideoName(videoId: string) {
	let name = names.get(videoId);
	if (!name) {
		name = fetchName(videoId);
		names.set(videoId, name);
	}
	return name;
}
