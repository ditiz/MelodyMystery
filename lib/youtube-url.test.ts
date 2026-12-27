import { expect, test } from "bun:test";
import { parsePlaylistId } from "./youtube-url";

const ID = "PLG7EWwhWrY25Q7RiWjWB20aiyPszZMlk5";

test.each([
	ID,
	`  ${ID} `,
	`https://www.youtube.com/playlist?list=${ID}`,
	`https://www.youtube.com/playlist?list=${ID}&si=share`,
	`https://www.youtube.com/watch?v=dQw4w9WgXcQ&list=${ID}`,
	`https://www.youtube.com/watch?v=dQw4w9WgXcQ&list=${ID}&index=3`,
	`https://music.youtube.com/playlist?list=${ID}`,
	`https://youtu.be/dQw4w9WgXcQ?list=${ID}`,
	`youtube.com/playlist?list=${ID}`,
])("reads the playlist id from %p", (input) => {
	expect(parsePlaylistId(input)).toBe(ID);
});

test.each([
	"",
	"   ",
	"https://www.youtube.com/watch?v=dQw4w9WgXcQ",
	"my list",
])("rejects %p", (input) => {
	expect(parsePlaylistId(input)).toBeNull();
});
