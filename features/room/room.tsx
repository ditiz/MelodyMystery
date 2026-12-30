"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import Loader from "@/components/ui/Loader";
import DeezerCredit from "@/features/music-quizz/deezer-credit";
import PlaylistIntro, {
	usePlaylistName,
} from "@/features/music-quizz/playlist-intro";
import { useIsLate, useRoomConnection } from "@/hooks/useRoomConnection";
import { useRoomHost } from "@/hooks/useRoomHost";
import { useRoomMusic } from "@/hooks/useRoomMusic";
import { useRoomRound } from "@/hooks/useRoomRound";
import { useTapGuard } from "@/hooks/useTapGuard";
import { useWakeLock } from "@/hooks/useWakeLock";
import { type PlaylistRef, playlistPath } from "@/lib/music-source";
import type { RoomPlaylist } from "@/lib/room";
import type { RoomTarget } from "@/lib/room-connection";
import { isRoomId, NEW_ROOM, newRoomName, roomPath } from "@/lib/room-link";
import { readRoomMemory, saveRoomMemory } from "@/lib/room-memory";
import RoomForm, { PlaceToggle } from "./room-form";
import RoomLobby from "./room-lobby";
import RoomPlaylists from "./room-playlists";
import { PROBLEMS, RoomNote } from "./room-problem";
import RoomResult from "./room-result";
import RoomRound from "./room-round";

const RULES = "A song plays. Find its title among four, as fast as you can.";
/** To be on the list of the host, once they are reached. */
const SEAT_TIMEOUT = 10_000;

interface RoomScreenProps {
	playlist: PlaylistRef & { name: string };
	playing?: boolean;
	hasSmallCover?: boolean;
	text: string;
	children?: React.ReactNode;
}

const RoomScreen = ({
	playlist,
	playing = false,
	hasSmallCover,
	text,
	children,
}: RoomScreenProps) => {
	const titleRef = useRef<HTMLHeadingElement>(null);

	// The form that had the focus is gone: keyboards start from the top again
	// biome-ignore lint/correctness/useExhaustiveDependencies: a new text is a new screen
	useEffect(() => {
		if (document.activeElement !== document.body) return;
		titleRef.current?.focus({ preventScroll: true });
	}, [text]);

	return (
		<article className="gutter flex flex-1 flex-col">
			<div className="flex min-h-12 items-center justify-end">
				{playlist.source === "deezer" ? <DeezerCredit /> : null}
			</div>
			<PlaylistIntro
				playlist={playlist}
				playing={playing}
				hasSmallCover={hasSmallCover}
				text={text}
				titleRef={titleRef}
			>
				{children}
			</PlaylistIntro>
		</article>
	);
};

const PlayAlone = ({ playlist }: { playlist: PlaylistRef }) => (
	<Button asChild size="lg" variant="secondary">
		<Link href={playlistPath(playlist)}>Play alone</Link>
	</Button>
);

interface OpenRoomProps {
	playlist: PlaylistRef & { name: string };
	onOpen: (name: string) => void;
}

const OpenRoom = ({ playlist, onOpen }: OpenRoomProps) => {
	const [speakers, setSpeakers] = useState(() => readRoomMemory().speakers);

	return (
		<RoomScreen
			playlist={playlist}
			text={`Play it with friends, each on their own device. ${RULES}`}
		>
			<RoomForm
				submitLabel="Open the room"
				onSubmit={(name) => {
					saveRoomMemory({ speakers });
					onOpen(name);
				}}
			>
				<PlaceToggle value={speakers} onChange={setSpeakers} />
			</RoomForm>
		</RoomScreen>
	);
};

interface JoinedRoomProps {
	/** The first one: the host can change it later. */
	playlist: RoomPlaylist;
	target: RoomTarget;
	/** Null until the player has given one here. */
	name: string | null;
	onName: (name: string) => void;
}

const JoinedRoom = ({
	playlist,
	target,
	name: givenName,
	onName,
}: JoinedRoomProps) => {
	const { connection, game, isHostHere, failure } = useRoomConnection(target);
	const isHost = !!connection?.isHost;
	// The host who reloads the page is not asked again. Only read once: another
	// tab can change it, and a host with a new name opens the game again.
	const [lastName] = useState(() => readRoomMemory().name || null);
	const name = givenName ?? (isHost ? lastName : null);

	const music = useRoomMusic(
		game && (isHost || game.speakers === "everyone") ? game.playlist : null,
	);
	const { referee, trouble } = useRoomHost(
		connection,
		name,
		playlist,
		music.findSong,
	);
	const round = useRoomRound(connection, game, music, !!name);
	const phase = game?.phase ?? "lobby";
	// Also in the lobby: nobody gets in while the host's phone is asleep
	useWakeLock(!!name);

	const [isPicking, setIsPicking] = useState(false);
	const pickPlaylist = () => setIsPicking(true);
	const choosePlaylist = useCallback(
		(chosen: RoomPlaylist) => {
			referee?.changePlaylist(chosen);
			setIsPicking(false);
			window.scrollTo(0, 0);
		},
		[referee],
	);

	const step = name ? phase : "form";
	const guardTaps = useTapGuard(
		isPicking ? "picking" : step === "guessing" ? null : step,
	);

	useEffect(() => {
		if (name) connection?.profiles.set({ name }).catch(console.warn);
	}, [connection, name]);

	// A new room only gets its id once it is open. The page must not change.
	const shown = game?.playlist ?? playlist;
	const path = connection ? roomPath(shown, connection.roomId) : null;
	useEffect(() => {
		if (path) window.history.replaceState(null, "", path);
	}, [path]);

	const isSeated = !!round.me;
	const isUnseated = useIsLate(
		!!name && !!game && isHostHere && !isSeated,
		SEAT_TIMEOUT,
	);

	const retry = () => window.location.reload();
	const hostName = game?.players[0].name;

	const notes =
		(isHost && failure) || (game && !isHostHere) || isUnseated ? (
			<div className="flex flex-col gap-3 pb-4">
				{isHost && failure ? (
					<RoomNote onRetry={retry}>{PROBLEMS[failure]}</RoomNote>
				) : null}
				{!isHostHere ? (
					<RoomNote onRetry={retry}>
						{hostName} cannot be reached. You are back in the game as soon as
						they are.
					</RoomNote>
				) : null}
				{isUnseated ? (
					<RoomNote onRetry={retry}>{PROBLEMS["wrong-clock"]}</RoomNote>
				) : null}
			</div>
		) : null;

	const screen = () => {
		// Those who are in stay there, and see it above the players
		if (failure && !isHost && !isSeated) {
			return (
				<RoomScreen playlist={shown} text={PROBLEMS[failure]}>
					<div className="mt-6 flex flex-wrap gap-3 lg:mt-9">
						<Button size="lg" variant="highlight" onClick={retry}>
							Try again
						</Button>
						<PlayAlone playlist={shown} />
					</div>
				</RoomScreen>
			);
		}

		if (isHost && !name) {
			return (
				<RoomScreen playlist={shown} text={RULES}>
					<RoomForm submitLabel="Back to the room" onSubmit={onName} />
				</RoomScreen>
			);
		}

		if (!connection || !game || (name && !isHostHere && !isSeated)) {
			return (
				<RoomScreen
					playlist={shown}
					text="Players are linked directly to each other. It takes a few seconds."
				>
					<p
						role="status"
						className="mt-6 flex items-center gap-4 font-semibold text-lg lg:mt-9"
					>
						<Loader />
						{"newRoom" in target ? "Opening the room" : "Looking for the room"}
					</p>
				</RoomScreen>
			);
		}

		if (!name) {
			return (
				<RoomScreen
					playlist={shown}
					playing
					text={
						phase === "lobby"
							? `${hostName} invites you to a blind test. ${RULES}`
							: `${hostName} has started a blind test. Join it now, and play from the next song.`
					}
				>
					<RoomForm submitLabel="Join" onSubmit={onName} />
				</RoomScreen>
			);
		}

		const { selfId } = connection;
		if (referee && isPicking) {
			return (
				<RoomPlaylists
					current={shown}
					onChoose={choosePlaylist}
					onClose={() => setIsPicking(false)}
				/>
			);
		}

		if (isSeated && phase === "over") {
			return (
				<RoomResult
					game={game}
					selfId={selfId}
					referee={referee}
					rounds={round.rounds}
					notes={notes}
					onPickPlaylist={pickPlaylist}
				/>
			);
		}

		if (isSeated && phase !== "lobby") {
			return (
				<RoomRound
					game={game}
					selfId={selfId}
					referee={referee}
					trouble={trouble}
					round={round}
					music={music}
					notes={notes}
					onPickPlaylist={pickPlaylist}
				/>
			);
		}

		return (
			<RoomScreen
				playlist={shown}
				playing
				hasSmallCover={isHost}
				text={
					isHost
						? "Your friends scan this code, or open the link."
						: `You are in. ${hostName} starts the game. ${
								game.speakers === "host"
									? "The music plays on their device."
									: "The music plays on every device."
							}`
				}
			>
				<RoomLobby
					game={game}
					roomId={connection.roomId}
					selfId={selfId}
					referee={referee}
					music={music}
					notes={notes}
					onPickPlaylist={pickPlaylist}
				/>
			</RoomScreen>
		);
	};

	return (
		<>
			<div className="contents" onClickCapture={guardTaps}>
				{screen()}
			</div>
			{/* It stays there from one game to the next, with its sound allowed */}
			<div ref={music.containerRef} className="offstage" inert />
		</>
	);
};

/** A blind test with friends, each in their own browser. */
const Room = ({ playlist }: { playlist: PlaylistRef }) => {
	// Only read once: the address of a new room changes when it is open
	const roomId = useSearchParams().get("room") ?? NEW_ROOM;
	const [target, setTarget] = useState<RoomTarget | null>(() =>
		roomId === NEW_ROOM ? null : { roomId },
	);
	const [name, setName] = useState<string | null>(null);
	const named = { ...playlist, name: usePlaylistName(playlist) };

	if (!target) {
		return (
			<OpenRoom
				playlist={named}
				onOpen={(name) => {
					setName(name);
					setTarget({ newRoom: newRoomName() });
				}}
			/>
		);
	}

	if ("roomId" in target && !isRoomId(target.roomId)) {
		return (
			<RoomScreen playlist={named} text={PROBLEMS["broken-link"]}>
				<div className="mt-6 lg:mt-9">
					<PlayAlone playlist={playlist} />
				</div>
			</RoomScreen>
		);
	}

	return (
		<JoinedRoom playlist={named} target={target} name={name} onName={setName} />
	);
};

export default Room;
