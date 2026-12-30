import { coverFor } from "@/lib/cover";
import { splitName } from "@/lib/lettering";
import type { PlaylistRef } from "@/lib/music-source";
import { cn } from "@/lib/utils";
import Lettering from "./lettering";

const BOX = { width: 100, height: 100, gap: 1.6 };

interface CoverProps {
	playlist: PlaylistRef & { name: string };
	playing?: boolean;
	className?: string;
}

/** The sleeve of a playlist: its name, set as an equalizer. */
const Cover = ({ playlist, playing, className }: CoverProps) => {
	const { ground, inks, wave } = coverFor(playlist);

	return (
		<div
			className={cn("grid aspect-square place-items-center", className)}
			style={{ background: ground }}
		>
			<Lettering
				lines={splitName(playlist.name)}
				box={BOX}
				wave={wave}
				inks={inks}
				playing={playing}
				className="w-[86%]"
			/>
		</div>
	);
};

export default Cover;
