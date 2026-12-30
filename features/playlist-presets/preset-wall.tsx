"use client";

import { useAtomValue } from "jotai";
import PlaylistCard from "@/components/playlist-card";
import { PLAYLIST_PRESETS } from "@/lib/playlist-presets";
import { musicSourceAtom } from "@/state/music-source";

const PresetWall = () => {
	const source = useAtomValue(musicSourceAtom);

	return (
		<ul className="grid grid-cols-2 gap-x-4 gap-y-8 lg:grid-cols-4 lg:gap-x-6 lg:gap-y-10">
			{PLAYLIST_PRESETS[source].map(({ id, name, description }) => (
				<li key={id}>
					<PlaylistCard
						playlist={{ source, id, name }}
						description={description}
					/>
				</li>
			))}
		</ul>
	);
};

export default PresetWall;
