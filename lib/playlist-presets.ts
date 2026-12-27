import deezerPresets from "@/data/deezer-playlists.json";
import youtubePresets from "@/data/playlists.json";
import type { PlaylistPreset } from "@/types/Playlist";
import type { MusicSource } from "./music-source";

export const PLAYLIST_PRESETS: Record<MusicSource, PlaylistPreset[]> = {
	youtube: youtubePresets,
	deezer: deezerPresets,
};
