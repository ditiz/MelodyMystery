import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { completeBrowser } from "./old-browsers";

const { withResolvers } = Promise;
const { any } = AbortSignal;

/** What iPhones have before iOS 17.4. */
beforeEach(() => {
	Object.assign(Promise, { withResolvers: undefined });
	Object.assign(AbortSignal, { any: undefined });
});
afterEach(() => {
	Object.assign(Promise, { withResolvers });
	Object.assign(AbortSignal, { any });
});

describe("completeBrowser", () => {
	test("adds promises that are settled from the outside", async () => {
		completeBrowser();
		const right = Promise.withResolvers<number>();
		right.resolve(1);
		expect(await right.promise).toBe(1);

		const wrong = Promise.withResolvers<number>();
		wrong.reject(new Error("no"));
		expect(wrong.promise).rejects.toThrow("no");
	});

	test("adds signals that follow several others", () => {
		completeBrowser();
		const [first, second] = [new AbortController(), new AbortController()];
		const signal = AbortSignal.any([first.signal, second.signal]);
		expect(signal.aborted).toBe(false);

		second.abort("late");
		first.abort("too late");
		expect(signal.aborted).toBe(true);
		expect(signal.reason).toBe("late");
	});

	test("follows a signal that is already aborted", () => {
		completeBrowser();
		const signal = AbortSignal.any([AbortSignal.abort("before")]);
		expect(signal.reason).toBe("before");
	});

	test("keeps what the browser has", () => {
		Object.assign(Promise, { withResolvers });
		completeBrowser();
		expect(Promise.withResolvers).toBe(withResolvers);
	});
});
