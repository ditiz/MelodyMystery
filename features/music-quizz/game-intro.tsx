import { useEffect, useState, ViewTransition } from "react";
import Cover from "@/components/cover";
import { Button } from "@/components/ui/button";
import Loader from "@/components/ui/Loader";
import type { BattleKind } from "@/lib/battle";
import { type PlaylistRef, SOURCE_LABELS } from "@/lib/music-source";
import { getHistory } from "@/lib/playlist-history";
import { PLAYLIST_PRESETS } from "@/lib/playlist-presets";
import CopyLinkButton from "./copy-link-button";

/** Presets have a name, and so do the playlists already played here. */
function usePlaylistName({ source, id }: PlaylistRef) {
	const preset = PLAYLIST_PRESETS[source].find((p) => p.id === id)?.name;
	const [saved, setSaved] = useState<string>();

	useEffect(() => {
		const entry = getHistory().find((e) => e.source === source && e.id === id);
		setSaved(entry?.name);
	}, [source, id]);

	return preset ?? saved ?? "Mystery playlist";
}

interface GameIntroProps {
	playlist: PlaylistRef;
	/** What the game is, in a sentence or two. */
	rules: string;
	/** For those with a keyboard. */
	controls: string;
	/** What can still be changed before it starts. */
	settings?: React.ReactNode;
	battle?: BattleKind;
	isLoading: boolean;
	isResuming: boolean;
	onStart: () => void;
}

const GameIntro = ({
	playlist,
	rules,
	controls,
	settings,
	battle,
	isLoading,
	isResuming,
	onStart,
}: GameIntroProps) => {
	const name = usePlaylistName(playlist);

	return (
		<section className="flex flex-1 flex-col justify-center gap-6 py-4 lg:flex-row lg:items-center lg:gap-16 lg:py-8">
			<ViewTransition
				name={`cover-${playlist.source}-${playlist.id}`}
				share="cover"
				default="none"
			>
				<Cover
					playlist={{ ...playlist, name }}
					playing={!isLoading}
					className="w-full max-w-[min(30rem,60dvh)] max-lg:max-w-48"
				/>
			</ViewTransition>
			<div className="max-w-xl">
				<h1 className="headline break-words text-4xl lg:text-7xl">{name}</h1>
				<p className="mt-3 text-pretty text-lg text-muted-foreground lg:mt-5 lg:text-xl">
					{rules} Music from {SOURCE_LABELS[playlist.source]}.
					<span className="max-lg:hidden"> {controls}</span>
				</p>
				{settings ? (
					<div className="mt-5 flex flex-wrap gap-x-6 gap-y-4 lg:mt-9">
						{settings}
					</div>
				) : null}
				<div className="mt-6 flex flex-wrap gap-3 lg:mt-9">
					<Button
						size="lg"
						variant={isLoading ? "secondary" : "highlight"}
						className="min-w-44 disabled:opacity-100"
						disabled={isLoading}
						onClick={onStart}
					>
						{isLoading ? (
							<>
								<Loader /> Loading
							</>
						) : isResuming ? (
							"Keep playing"
						) : (
							"Start"
						)}
					</Button>
					<CopyLinkButton playlist={playlist} battle={battle} />
				</div>
			</div>
		</section>
	);
};

export default GameIntro;
