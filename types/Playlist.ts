import type { Style } from "@/lib/playlist-styles";

export interface PlaylistPreset {
	id: string;
	name: string;
	description: string;
	styles: Style[];
	/** On Deezer, for the presets made for one artist. */
	artistId?: number;
}
