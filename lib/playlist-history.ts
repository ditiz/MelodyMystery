import { PLAYLIST_HISTORY } from "./constants";

export interface HistoryEntry {
	id: string;
	name: string;
}

// Stored as "name:id;name:id", oldest first. Names may contain ":", ids cannot.
export function parseHistory(raw: string): HistoryEntry[] {
	const byId = new Map<string, HistoryEntry>();

	for (const entry of raw.split(";")) {
		const separator = entry.lastIndexOf(":");
		if (separator === -1) continue;

		const id = entry.slice(separator + 1);
		if (!id) continue;

		// Re-inserting moves a replayed playlist to the most recent position
		byId.delete(id);
		byId.set(id, { id, name: entry.slice(0, separator) });
	}

	return [...byId.values()];
}

export function serializeHistory(entries: HistoryEntry[]) {
	return entries
		.map(({ id, name }) => `${name.replaceAll(";", ",")}:${id}`)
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

export const addToHistory = ({ id, name }: HistoryEntry) =>
	saveHistory([...getHistory(), { id, name }]);

export const deleteFromHistory = (id: string) =>
	saveHistory(getHistory().filter((entry) => entry.id !== id));
