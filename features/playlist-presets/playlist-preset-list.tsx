"use client";

import { useAtomValue } from "jotai";
import { PLAYLIST_PRESETS } from "@/lib/playlist-presets";
import { getGradient } from "@/lib/utils";
import { musicSourceAtom } from "@/state/music-source";
import PlaylistPresetItem from "./playlist-preset-item";

const PlaylistPresetList = () => {
	const source = useAtomValue(musicSourceAtom);

	return (
		<section className="grid md:grid-cols-3 gap-4">
			{PLAYLIST_PRESETS[source].map((playlist, index) => (
				<PlaylistPresetItem
					key={playlist.id}
					source={source}
					playlist={playlist}
					borderColor={getGradient(index)}
				/>
			))}
		</section>
	);
};

export default PlaylistPresetList;
