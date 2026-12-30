import { memo } from "react";
import PlaylistCard from "@/components/playlist-card";
import type { MusicSource } from "@/lib/music-source";
import type { FoundPreset } from "@/lib/preset-search";

interface PresetWallProps {
	source: MusicSource;
	found: FoundPreset[];
}

// Not in 6 columns: covers take turns in 6 colors
const PresetWall = ({ source, found }: PresetWallProps) => (
	<ul className="grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 md:grid-cols-4 lg:gap-x-6 lg:gap-y-9 xl:grid-cols-5">
		{found.map(({ preset: { id, name, description }, artist }) => (
			<li key={id}>
				<PlaylistCard
					playlist={{ source, id, name }}
					description={artist ? `With ${artist}` : description}
				/>
			</li>
		))}
	</ul>
);

// Drawing it takes longer than typing a letter
export default memo(PresetWall);
