import { PLAYLIST_HISTORY } from "./constants";
import type { PlaylistRef } from "./music-source";

export interface HistoryEntry extends PlaylistRef {
	name: string;
}

const DEEZER_PREFIX = "deezer/";

// Stored as "name:id;name:deezer/id", oldest first. Names may contain ":", ids
// cannot. Ids without a prefix are YouTube ones.
export function parseHistory(raw: string): HistoryEntry[] {
	const byKey = new Map<string, HistoryEntry>();

	for (const entry of raw.split(";")) {
		const separator = entry.lastIndexOf(":");
		if (separator === -1) continue;

		const key = entry.slice(separator + 1);
		if (!key) continue;

		// Re-inserting moves a replayed playlist to the most recent position
		byKey.delete(key);
		byKey.set(key, {
			...(key.startsWith(DEEZER_PREFIX)
				? { source: "deezer", id: key.slice(DEEZER_PREFIX.length) }
				: { source: "youtube", id: key }),
			name: entry.slice(0, separator),
		});
	}

	return [...byKey.values()];
}

export function serializeHistory(entries: HistoryEntry[]) {
	return entries
		.map(({ source, id, name }) => {
			const prefix = source === "deezer" ? DEEZER_PREFIX : "";
			return `${name.replaceAll(";", ",")}:${prefix}${id}`;
		})
		.join(";");
}

export function getHistory() {
	return parseHistory(localStorage.getItem(PLAYLIST_HISTORY) ?? "");
}

function saveHistory(entries: HistoryEntry[]) {
	const raw = serializeHistory(entries);
	localStorage.setItem(PLAYLIST_HISTORY, raw);
	return parseHistory(raw);
}

export const addToHistory = (entry: HistoryEntry) =>
	saveHistory([...getHistory(), entry]);

export const deleteFromHistory = ({ source, id }: PlaylistRef) =>
	saveHistory(
		getHistory().filter((entry) => entry.source !== source || entry.id !== id),
	);
