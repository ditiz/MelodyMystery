import { clearName } from "./clear-name";
import { readTitle, type SongName } from "./song-title";

/** A name as YouTube gives it, and all the words it was read from. */
interface VideoReading {
	name: SongName;
	heard: string;
}

const readings = new Map<string, Promise<VideoReading | null>>();
const names = new Map<string, Promise<SongName | null>>();

async function fetchReading(videoId: string): Promise<VideoReading | null> {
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
		return { name: readTitle(title, channel), heard: `${title} ${channel}` };
	} catch {
		// Offline or blocked: do not remember it, the next call may work
		readings.delete(videoId);
		names.delete(videoId);
		return null;
	}
}

function getReading(videoId: string) {
	let reading = readings.get(videoId);
	if (!reading) {
		reading = fetchReading(videoId);
		readings.set(videoId, reading);
	}
	return reading;
}

/** Name read from the title of a video, or null when YouTube gives none. */
export const readVideoName = async (videoId: string) =>
	(await getReading(videoId))?.name ?? null;

/** The same, completed when it has no artist or is in another alphabet. */
export function getVideoName(videoId: string) {
	let name = names.get(videoId);
	if (!name) {
		name = getReading(videoId).then(
			(reading) => reading && clearName(reading.name, reading.heard),
		);
		names.set(videoId, name);
	}
	return name;
}
