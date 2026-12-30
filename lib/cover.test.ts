import { describe, expect, test } from "bun:test";
import { coverFor } from "./cover";
import { PLAYLIST_PRESETS } from "./playlist-presets";

describe("coverFor", () => {
	test("always gives the same cover to a playlist", () => {
		const playlist = { source: "youtube", id: "PLsomething123" } as const;
		expect(coverFor(playlist)).toEqual(coverFor({ ...playlist }));
	});

	test("does not give every playlist the same cover", () => {
		const grounds = Array.from(
			{ length: 40 },
			(_, i) => coverFor({ source: "deezer", id: String(1000 + i) }).ground,
		);
		expect(new Set(grounds).size).toBeGreaterThan(3);
	});

	// From two to five columns wide: a neighbour is as many covers away
	test.each(["youtube", "deezer"] as const)(
		"gives neighbours in the %s presets another ground",
		(source) => {
			const grounds = PLAYLIST_PRESETS[source].map(
				({ id }) => coverFor({ source, id }).ground,
			);
			grounds.forEach((ground, i) => {
				for (const step of [1, 2, 3, 4, 5])
					expect(grounds[i + step]).not.toBe(ground);
			});
		},
	);
});
