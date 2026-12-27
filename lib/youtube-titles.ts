const titles = new Map<string, Promise<string | null>>();

async function fetchTitle(videoId: string): Promise<string | null> {
	const url = new URL("https://www.youtube.com/oembed");
	url.searchParams.set("format", "json");
	url.searchParams.set("url", `https://www.youtube.com/watch?v=${videoId}`);

	try {
		const response = await fetch(url);
		if (!response.ok) return null;
		const { title } = (await response.json()) as { title?: string };
		return title || null;
	} catch {
		// Offline or blocked: do not remember it, the next call may work
		titles.delete(videoId);
		return null;
	}
}

/** Title of a video, or null when YouTube does not give one. */
export function getVideoTitle(videoId: string) {
	let title = titles.get(videoId);
	if (!title) {
		title = fetchTitle(videoId);
		titles.set(videoId, title);
	}
	return title;
}
