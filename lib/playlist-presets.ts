import deezerPresets from "@/data/deezer-playlists.json";
import youtubePresets from "@/data/playlists.json";
import type { PlaylistPreset } from "@/types/Playlist";
import type { BattleKind } from "./battle";
import type { MusicSource, PlaylistRef } from "./music-source";

// A test checks that the styles in these files exist
export const PLAYLIST_PRESETS: Record<MusicSource, PlaylistPreset[]> = {
	youtube: youtubePresets as PlaylistPreset[],
	deezer: deezerPresets as PlaylistPreset[],
};

const isForManyArtists = ({ styles }: PlaylistPreset) =>
	!styles.includes("artists");

/** Playlists made for one artist have nobody to put in an artist battle. */
export const presetsFor = (source: MusicSource, battle?: BattleKind) =>
	battle === "artists"
		? PLAYLIST_PRESETS[source].filter(isForManyArtists)
		: PLAYLIST_PRESETS[source];

/** One of our presets, made for one artist. */
export const isForOneArtist = ({ source, id }: PlaylistRef) =>
	PLAYLIST_PRESETS[source].some(
		(preset) => preset.id === id && !isForManyArtists(preset),
	);
