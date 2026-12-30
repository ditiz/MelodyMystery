import { expect, test } from "bun:test";
import type { FoundSong, SearchFailure } from "./next-song";
import { openGame, type RoomGame, rankPlayers, waitedFor } from "./room";
import { createReferee } from "./room-referee";

const PLAYLIST = { source: "deezer", id: "1", name: "80s Hits" } as const;
const CHOICES = ["a", "b", "c", "d"].map((id) => ({
	id,
	name: { artist: id, song: id, note: "", noise: "", original: "" },
}));
const songOf = (answerId: string): FoundSong => ({
	answerId,
	choices: CHOICES,
	start: 45,
});

/** Mathieu, Léa and Tom. Songs come in this order. */
function setup(...found: (FoundSong | SearchFailure | null)[]) {
	const sent: RoomGame[] = [];
	const troubles: (SearchFailure | null)[] = [];
	const searches: (() => boolean)[] = [];
	const referee = createReferee(
		openGame({ id: "host", name: "Mathieu" }, "host", PLAYLIST),
		{
			send: (game) => sent.push(game),
			findSong: async (isOutdated) => {
				searches.push(isOutdated);
				return found.length ? (found.shift() ?? null) : songOf("a");
			},
			onTrouble: (trouble) => troubles.push(trouble),
		},
	);
	referee.seat("1", "Léa");
	referee.seat("2", "Tom");

	const last = () => sent[sent.length - 1];
	const answer = (id: string, choiceId: string, elapsedMs = 0) =>
		referee.answer(id, { roundId: last().roundId ?? "", choiceId, elapsedMs });
	const points = () => last().players.map((player) => player.points);
	return { referee, sent, troubles, searches, last, answer, points };
}

test("plays a game from the start to the scoreboard", async () => {
	const { referee, last, answer } = setup(songOf("a"), songOf("b"));
	await referee.start(2);
	expect(last()).toMatchObject({ phase: "guessing", round: 1, nbRound: 2 });

	answer("1", "a", 10_000);
	answer("2", "c", 1_000);
	expect(last().phase).toBe("guessing");
	answer("host", "a", 30_000);
	expect(last()).toMatchObject({ phase: "answered", answerId: "a" });

	await referee.next();
	expect(last()).toMatchObject({ phase: "guessing", round: 2 });
	for (const id of ["host", "1", "2"]) answer(id, "b", 0);

	await referee.next();
	expect(last().phase).toBe("over");
	expect(rankPlayers(last()).map(({ name, points }) => [name, points])).toEqual(
		[
			["Léa", 190],
			["Mathieu", 170],
			["Tom", 100],
		],
	);
});

test("plays game after game in the same room", async () => {
	const { referee, last, answer, points } = setup();
	const playRound = async () => {
		for (const id of ["host", "1", "2"]) answer(id, "a");
		await referee.next();
	};
	const rounds = new Set<string | null>();
	for (let i = 0; i < 3; i++) {
		await referee.start(1);
		expect(points()).toEqual([0, 0, 0]);
		rounds.add(last().roundId);
		await playRound();
		expect(last().phase).toBe("over");
		expect(points()).toEqual([100, 100, 100]);
	}
	expect(rounds.size).toBe(3);
});

test("never sends the answer before it is shown", async () => {
	const { referee, sent } = setup(songOf("c"));
	await referee.start(1);
	expect(sent.every((game) => game.answerId === null)).toBe(true);
	expect(sent.every((game) => game.song === null)).toBe(true);
	referee.showAnswer();
	expect(sent.at(-1)?.answerId).toBe("c");
});

test("says what to play when every device does", async () => {
	const { referee, last } = setup(songOf("c"));
	referee.changeSpeakers("everyone");
	await referee.start(1);
	expect(last().song).toEqual({ id: "c", start: 45 });
});

test("only counts the first answer, for the round being played", async () => {
	const { referee, last, answer, points } = setup();
	await referee.start(3);
	const { roundId } = last();
	answer("1", "b");
	answer("1", "a");
	referee.showAnswer();
	expect(points()).toEqual([0, 0, 0]);

	await referee.next();
	referee.answer("1", { roundId: roundId ?? "", choiceId: "a", elapsedMs: 0 });
	expect(waitedFor(last())).toHaveLength(3);
});

test("forgets the answers of the round before", async () => {
	const { referee, answer, points } = setup(songOf("a"), songOf("a"));
	await referee.start(2);
	answer("1", "a");
	referee.showAnswer();
	await referee.next();
	referee.showAnswer();
	expect(points()).toEqual([0, 100, 0]);
});

test("does not wait for someone who leaves", async () => {
	const { referee, last, answer } = setup();
	await referee.start(1);
	answer("host", "a");
	answer("1", "a");
	expect(last().phase).toBe("guessing");
	referee.leave("2");
	expect(last().phase).toBe("answered");
});

test("shows the answer without those who sleep", async () => {
	const { referee, last, answer, points } = setup();
	await referee.start(1);
	answer("host", "a", 5_000);
	referee.showAnswer();
	expect(last().phase).toBe("answered");
	expect(points()).toEqual([95, 0, 0]);
});

test("asks for the first song during the click", () => {
	const { referee, searches } = setup();
	referee.start(1);
	expect(searches).toHaveLength(1);
});

test("tells the host when no song plays, and can try again", async () => {
	const { referee, last, troubles } = setup("autoplay", songOf("b"));
	await referee.start(1);
	expect(last().phase).toBe("searching");
	expect(troubles.at(-1)).toBe("autoplay");
	await referee.search();
	expect(last()).toMatchObject({ phase: "guessing", round: 1 });
	expect(troubles.at(-1)).toBeNull();
});

// The playlist is loading again, for example
test("does not search forever when nothing can be played yet", async () => {
	const { referee, last, troubles } = setup(null);
	await referee.start(1);
	expect(troubles.at(-1)).toBe("timeout");
	await referee.search();
	expect(last().phase).toBe("guessing");
});

test("forgets the search when the game is stopped", async () => {
	const { referee, last, searches } = setup();
	const started = referee.start(1);
	referee.stop();
	await started;
	expect(searches[0]()).toBe(true);
	expect(last()).toMatchObject({ phase: "lobby", roundId: null });
});

test("changes the playlist without losing anyone", async () => {
	const { referee, last } = setup();
	await referee.start(1);
	referee.showAnswer();
	await referee.next();
	const metal = { source: "youtube", id: "2", name: "Metal" } as const;
	referee.changePlaylist(metal);
	expect(last()).toMatchObject({ phase: "lobby", playlist: metal });
	expect(last().players).toHaveLength(3);
});
