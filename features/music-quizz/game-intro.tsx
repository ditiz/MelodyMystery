import { Button } from "@/components/ui/button";
import Loader from "@/components/ui/Loader";
import type { BattleKind } from "@/lib/battle";
import { type PlaylistRef, SOURCE_LABELS } from "@/lib/music-source";
import CopyLinkButton from "./copy-link-button";
import PlaylistIntro, { usePlaylistName } from "./playlist-intro";

interface GameIntroProps {
	playlist: PlaylistRef;
	/** What the game is, in a sentence or two. */
	rules: string;
	/** For those with a keyboard. */
	controls: string;
	/** What can still be changed before it starts. */
	settings?: React.ReactNode;
	/** Other things to do than start, next to it. */
	actions?: React.ReactNode;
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
	actions,
	battle,
	isLoading,
	isResuming,
	onStart,
}: GameIntroProps) => {
	const name = usePlaylistName(playlist);

	return (
		<PlaylistIntro
			playlist={{ ...playlist, name }}
			playing={!isLoading}
			text={
				<>
					{rules} Music from {SOURCE_LABELS[playlist.source]}.
					<span className="max-lg:hidden"> {controls}</span>
				</>
			}
		>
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
				{actions}
				<CopyLinkButton playlist={playlist} battle={battle} />
			</div>
		</PlaylistIntro>
	);
};

export default GameIntro;
