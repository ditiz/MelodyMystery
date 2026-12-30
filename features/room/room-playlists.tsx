import { Provider } from "jotai";
import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import PresetBrowser from "@/features/playlist-presets/preset-browser";
import type { RoomPlaylist } from "@/lib/room";

interface RoomPlaylistsProps {
	current: RoomPlaylist;
	/** Must stay the same function. */
	onChoose: (playlist: RoomPlaylist) => void;
	onClose: () => void;
}

/** The home page inside a room: leaving the page would close it. */
const RoomPlaylists = ({ current, onChoose, onClose }: RoomPlaylistsProps) => {
	const titleRef = useRef<HTMLHeadingElement>(null);
	useEffect(() => {
		window.scrollTo(0, 0);
		titleRef.current?.focus({ preventScroll: true });
	}, []);

	return (
		<div className="gutter pt-1 pb-20">
			<div className="mb-5 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
				<h1
					ref={titleRef}
					tabIndex={-1}
					className="headline text-3xl outline-none lg:text-4xl"
				>
					Next playlist
				</h1>
				<Button variant="secondary" onClick={onClose}>
					Keep {current.name}
				</Button>
			</div>
			{/* Its own filters, and never a battle */}
			<Provider>
				<PresetBrowser onChoose={onChoose} />
			</Provider>
		</div>
	);
};

export default RoomPlaylists;
