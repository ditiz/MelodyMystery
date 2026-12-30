import { useEffect, useState, ViewTransition } from "react";
import Cover from "@/components/cover";
import type { PlaylistRef } from "@/lib/music-source";
import { getHistory } from "@/lib/playlist-history";
import { PLAYLIST_PRESETS } from "@/lib/playlist-presets";
import { cn } from "@/lib/utils";

/** Presets have a name, and so do the playlists already played here. */
export function usePlaylistName({ source, id }: PlaylistRef) {
	const preset = PLAYLIST_PRESETS[source].find((p) => p.id === id)?.name;
	const [saved, setSaved] = useState<string>();

	useEffect(() => {
		const entry = getHistory().find((e) => e.source === source && e.id === id);
		setSaved(entry?.name);
	}, [source, id]);

	return preset ?? saved ?? "Mystery playlist";
}

interface PlaylistIntroProps {
	playlist: PlaylistRef & { name: string };
	/** The cover moves once there is something to wait for. */
	playing: boolean;
	/** On a phone, leaves its room to what comes below. */
	hasSmallCover?: boolean;
	text: React.ReactNode;
	/** For a screen that changes by itself: its text is read out loud. */
	titleRef?: React.Ref<HTMLHeadingElement>;
	children?: React.ReactNode;
}

/** The sleeve of a playlist, and what to do with it. */
const PlaylistIntro = ({
	playlist,
	playing,
	hasSmallCover = false,
	text,
	titleRef,
	children,
}: PlaylistIntroProps) => (
	<section className="flex flex-1 flex-col justify-center gap-6 py-4 lg:flex-row lg:items-center lg:gap-16 lg:py-8">
		<ViewTransition
			name={`cover-${playlist.source}-${playlist.id}`}
			share="cover"
			default="none"
		>
			<Cover
				playlist={playlist}
				playing={playing}
				className={cn(
					"w-full max-w-[min(30rem,60dvh)]",
					hasSmallCover ? "max-lg:max-w-20" : "max-lg:max-w-48",
				)}
			/>
		</ViewTransition>
		<div className="max-w-xl">
			<h1
				ref={titleRef}
				tabIndex={titleRef ? -1 : undefined}
				className="headline break-words text-4xl outline-none lg:text-7xl"
			>
				{playlist.name}
			</h1>
			<p
				role={titleRef ? "status" : undefined}
				className="mt-3 text-pretty text-lg text-muted-foreground lg:mt-5 lg:text-xl"
			>
				{text}
			</p>
			{children}
		</div>
	</section>
);

export default PlaylistIntro;
