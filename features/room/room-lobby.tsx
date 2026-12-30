import { useAtomValue } from "jotai";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import Loader from "@/components/ui/Loader";
import NbRoundInput from "@/features/music-quizz/nb-round-input";
import type { RoomMusic } from "@/hooks/useRoomMusic";
import { playlistPath } from "@/lib/music-source";
import type { RoomGame } from "@/lib/room";
import { saveRoomMemory } from "@/lib/room-memory";
import type { Referee } from "@/lib/room-referee";
import { cn } from "@/lib/utils";
import { nbRoundAtom } from "@/state/music-quizz";
import { PlaceToggle } from "./room-form";
import RoomInvite from "./room-invite";
import RoomPlayers from "./room-players";
import { RoomNote } from "./room-problem";

interface RoomLobbyProps {
	game: RoomGame;
	roomId: string;
	selfId: string;
	/** Only for the host. */
	referee: Referee | null;
	music: RoomMusic;
	/** What is wrong, if anything. */
	notes: React.ReactNode;
	onPickPlaylist: () => void;
}

/** Between games: who is there, and what comes next. */
const RoomLobby = ({
	game,
	roomId,
	selfId,
	referee,
	music,
	notes,
	onPickPlaylist,
}: RoomLobbyProps) => {
	const nbRound = useAtomValue(nbRoundAtom);
	const players = <RoomPlayers players={game.players} selfId={selfId} />;

	if (!referee) {
		return (
			<div className="mt-6 flex flex-col gap-7 lg:mt-9">
				{notes}
				{players}
				<Button asChild size="lg" variant="secondary" className="self-start">
					<Link href="/">Leave</Link>
				</Button>
			</div>
		);
	}

	return (
		<div className="mt-6 flex flex-col gap-7 lg:mt-9">
			{notes}
			{music.error ? (
				<RoomNote onRetry={() => window.location.reload()}>
					{music.error}
				</RoomNote>
			) : null}
			<RoomInvite
				playlist={game.playlist}
				roomId={roomId}
				hostName={game.players[0].name}
			/>
			{players}
			<div className="flex flex-wrap gap-x-6 gap-y-4">
				<NbRoundInput />
				<PlaceToggle
					value={game.speakers}
					onChange={(speakers) => {
						saveRoomMemory({ speakers });
						referee.changeSpeakers(speakers);
					}}
				/>
			</div>
			<div className="gap-3 max-lg:contents lg:flex">
				{/* In sight as soon as someone is in, and not on the code before */}
				<Button
					size="lg"
					variant={music.isReady ? "highlight" : "secondary"}
					className={cn(
						"min-w-36 disabled:opacity-100",
						game.players.length > 1 &&
							"max-lg:sticky max-lg:bottom-4 max-lg:z-10",
					)}
					disabled={!music.isReady}
					onClick={() => referee.start(nbRound)}
				>
					{music.isReady || music.error ? (
						"Start"
					) : (
						<>
							<Loader /> Loading
						</>
					)}
				</Button>
				<Button
					size="lg"
					variant="secondary"
					className="self-start"
					onClick={onPickPlaylist}
				>
					Change playlist
				</Button>
			</div>
			<Button asChild variant="ghost" className="-ml-5 self-start">
				<Link href={playlistPath(game.playlist)}>Close the room</Link>
			</Button>
		</div>
	);
};

export default RoomLobby;
