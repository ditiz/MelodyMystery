import { describe, expect, test } from "bun:test";
import { addProblem, findFailure } from "./room-failure";

const LOOKING = {
	isHost: false,
	isHostHere: false,
	hasGame: false,
	isLate: false,
	problem: null,
};

describe("addProblem", () => {
	test("keeps the last one", () => {
		expect(addProblem(null, "no-relay")).toBe("no-relay");
		expect(addProblem("no-direct-link", "full")).toBe("full");
	});

	// The links that were being made when the room was full end up failing
	test("does not blame the network when the room is full", () => {
		expect(addProblem("full", "no-direct-link")).toBe("full");
	});
});

describe("findFailure", () => {
	test("says nothing while looking for the host", () => {
		expect(findFailure(LOOKING)).toBeNull();
	});

	test("gives up looking after a while", () => {
		expect(findFailure({ ...LOOKING, isLate: true })).toBe("not-found");
	});

	test.each(["full", "no-relay", "open-elsewhere", "unsupported"] as const)(
		"says %p at once",
		(problem) => {
			expect(findFailure({ ...LOOKING, problem })).toBe(problem);
		},
	);

	// It can be the link with someone else
	test("waits for the host before it blames the network", () => {
		const refused = { ...LOOKING, problem: "no-direct-link" } as const;
		expect(findFailure(refused)).toBeNull();
		expect(findFailure({ ...refused, isLate: true })).toBe("no-direct-link");
	});

	test("says the room is full, even when someone else let them in", () => {
		const refused = { ...LOOKING, hasGame: true, problem: "full" } as const;
		expect(findFailure(refused)).toBe("full");
	});

	test("forgets what went wrong once the host is here", () => {
		const inside = { ...LOOKING, isHostHere: true, hasGame: true };
		expect(findFailure({ ...inside, problem: "no-direct-link" })).toBeNull();
		expect(findFailure({ ...inside, isLate: true })).toBeNull();
	});

	test("suspects the clocks when the host is here but says nothing", () => {
		const silent = { ...LOOKING, isHostHere: true };
		expect(findFailure(silent)).toBeNull();
		expect(findFailure({ ...silent, isLate: true })).toBe("wrong-clock");
	});

	test("only tells the host what concerns the host", () => {
		const host = { ...LOOKING, isHost: true, isHostHere: true, hasGame: true };
		expect(findFailure({ ...host, problem: "no-relay" })).toBe("no-relay");
		expect(findFailure({ ...host, problem: "no-direct-link" })).toBeNull();
		expect(findFailure({ ...host, problem: "full" })).toBeNull();
	});
});
