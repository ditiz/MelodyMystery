import { Volume2 } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import Answers from "@/features/music-quizz/answers";
import DeezerCredit from "@/features/music-quizz/deezer-credit";
import GameProgress from "@/features/music-quizz/game-progress";
import NextButton from "@/features/music-quizz/next-button";
import {
	ReadoutView,
	sayName,
	usePointsLeft,
} from "@/features/music-quizz/readout";
import VolumeControl from "@/features/music-quizz/volume-control";
import { useAnswerKeys } from "@/hooks/useAnswerKeys";
import type { RoomMusic } from "@/hooks/useRoomMusic";
import type { RoomRound as Round } from "@/hooks/useRoomRound";
import { SOURCE_LABELS } from "@/lib/music-source";
import type { SearchFailure } from "@/lib/next-song";
import { PIGMENTS } from "@/lib/pigments";
import { type RoomGame, waitedFor } from "@/lib/room";
import type { Referee } from "@/lib/room-referee";
import Scoreboard from "./scoreboard";

const listNames = new Intl.ListFormat("en", { type: "conjunction" });

const TROUBLES: Record<SearchFailure, [title: string, text: string]> = {
	autoplay: ["Ready", "Your browser wants a click before it plays the music."],
	timeout: ["No answer", "is not responding. Try again in a moment."],
	"no-choices": ["No more songs", "Choose another playlist to go on."],
};

interface RoomRoundProps {
	game: RoomGame;
	selfId: string;
	/** Only for the host. */
	referee: Referee | null;
	trouble: SearchFailure | null;
	round: Round;
	music: RoomMusic;
	notes: React.ReactNode;
	onPickPlaylist: () => void;
}

/** A song to find, all together. */
const RoomRound = ({
	game,
	selfId,
	referee,
	trouble,
	round,
	music,
	notes,
	onPickPlaylist,
}: RoomRoundProps) => {
	const { phase, playlist } = game;
	const { me, choices, choiceId, startedAt } = round;
	const isShown = phase === "answered";
	const hostName = game.players[0].name;
	const playsHere = !!referee || game.speakers === "everyone";

	const right = game.choices.findIndex(({ id }) => id === game.answerId);
	const isRight = isShown && me?.last?.choiceId === game.answerId;
	const pointsLeft = usePointsLeft(startedAt, isShown || !!choiceId);
	const points = isShown
		? (me?.last?.points ?? 0)
		: me?.isWatching
			? 0
			: pointsLeft;

	useAnswerKeys(round.canAnswer ? choices : null, round.answer);

	const say = (): [title: string, text: string] => {
		if (trouble) {
			const [title, text] = TROUBLES[trouble];
			return trouble === "timeout"
				? [title, `${SOURCE_LABELS[playlist.source]} ${text}`]
				: [title, text];
		}
		if (phase === "searching") {
			return ["Finding a song", "Skipping those that cannot be played."];
		}
		if (isShown) {
			const answer = `${sayName(game.choices[right].name)}.`;
			if (me?.isWatching) return ["You play the next one", `It was ${answer}`];
			if (isRight) return ["That's the one", `${points} points for ${answer}`];
			return [me?.last ? "Not this time" : "Too late", `It was ${answer}`];
		}
		if (me?.isWatching) {
			return ["You play the next one", "This round had already started."];
		}
		if (choiceId || me?.hasAnswered) {
			// The host may not know yet that this one has answered
			const others = waitedFor(game).filter(({ id }) => id !== selfId);
			const names = listNames.format(others.map(({ name }) => name));
			return [
				"Got it",
				names ? `Waiting for ${names}.` : "Here is the answer.",
			];
		}
		if (!startedAt) {
			return round.listen
				? ["Ready", "Your browser wants a click before it plays the music."]
				: ["Here it comes", "The song is loading on this device."];
		}
		if (round.isSilent) {
			return [
				"Which one is playing?",
				"This song does not play on this device.",
			];
		}
		return [
			"Which one is playing?",
			playsHere
				? "Every second costs a point."
				: `Listen to ${hostName}'s device. Every second costs a point.`,
		];
	};
	const [title, text] = say();

	const action = () => {
		if (round.listen) {
			return (
				<Button
					size="lg"
					variant="highlight"
					className="w-full"
					onClick={round.listen}
				>
					<Volume2 /> Listen
				</Button>
			);
		}
		if (!referee) return null;
		if (trouble === "no-choices") {
			return (
				<Button
					size="lg"
					variant="highlight"
					className="w-full"
					onClick={onPickPlaylist}
				>
					Change playlist
				</Button>
			);
		}
		if (trouble) {
			return (
				<Button
					size="lg"
					variant="highlight"
					className="w-full"
					onClick={() => referee.search()}
				>
					{trouble === "autoplay" ? "Play the music" : "Try again"}
				</Button>
			);
		}
		if (isShown) {
			return (
				<NextButton
					isLast={game.round >= game.nbRound}
					onClick={() => referee.next()}
				/>
			);
		}
		// Someone may have fallen asleep
		return phase === "guessing" && me?.hasAnswered ? (
			<Button
				size="lg"
				variant="secondary"
				className="w-full"
				onClick={referee.showAnswer}
			>
				Show the answer
			</Button>
		) : null;
	};

	return (
		<article className="gutter flex flex-1 flex-col pb-4">
			<div className="flex min-h-12 items-center justify-between gap-3 sm:gap-4 lg:gap-8">
				<GameProgress
					round={game.round}
					nbRound={game.nbRound}
					rounds={round.rounds}
					score={me?.points ?? 0}
				/>
				{playlist.source === "deezer" ? <DeezerCredit /> : null}
				{playsHere ? (
					<VolumeControl
						defaultVolume={music.volume}
						onChange={music.setVolume}
					/>
				) : null}
			</div>
			{notes}

			<div className="flex flex-1 flex-col gap-6 xl:flex-row xl:gap-10">
				<div className="flex flex-1 flex-col gap-4 lg:grid lg:grid-cols-[1fr_auto] lg:grid-rows-[auto_1fr] lg:gap-6">
					<ReadoutView
						points={points}
						ink={isRight ? PIGMENTS[right] : undefined}
						title={title}
						text={text}
					/>
					{/* Its room is kept, or the answers would move under the finger */}
					<div className="pointer-events-none min-h-14 self-end *:pointer-events-auto max-lg:sticky max-lg:bottom-4 max-lg:z-10 max-lg:order-last max-lg:self-stretch max-lg:empty:hidden">
						{action()}
					</div>
					<Answers
						choices={choices}
						answerId={game.answerId}
						choiceId={choiceId}
						disabled={!round.canAnswer}
						onChoose={round.answer}
					/>
				</div>
				<div className="flex flex-col gap-4 xl:w-72 xl:justify-end">
					<Scoreboard game={game} selfId={selfId} />
					{isShown && !referee ? (
						<p className="text-muted-foreground">
							{hostName} starts the next song.
						</p>
					) : null}
					{referee ? (
						<Button
							variant="ghost"
							className="-ml-5 self-start"
							onClick={referee.stop}
						>
							Stop the game
						</Button>
					) : (
						<Button asChild variant="ghost" className="-ml-5 self-start">
							<Link href="/">Leave</Link>
						</Button>
					)}
				</div>
			</div>
		</article>
	);
};

export default RoomRound;
