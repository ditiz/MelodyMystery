import type { Style } from "@/lib/playlist-styles";

export interface PlaylistPreset {
	id: string;
	name: string;
	description: string;
	styles: Style[];
}
