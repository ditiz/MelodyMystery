export type MusicSource = "youtube" | "deezer";

export const SOURCE_LABELS: Record<MusicSource, string> = {
	youtube: "YouTube",
	deezer: "Deezer",
};

export interface PlaylistRef {
	source: MusicSource;
	id: string;
}

// YouTube has no prefix so that links shared before Deezer existed still work
export const playlistPath = ({ source, id }: PlaylistRef) =>
	source === "deezer" ? `/quizz/deezer/${id}` : `/quizz/${id}`;
