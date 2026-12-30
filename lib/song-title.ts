import { isLatin } from "./latin";

export interface SongName {
	/** Empty when nothing says who it is. */
	artist: string;
	song: string;
	/** What tells versions apart: "(Live)", "ft. Rihanna"... */
	note: string;
	/** "(Official Video)", "[HD]"... Only useful when two names are the same. */
	noise: string;
	/** The name before it was put in Latin letters. */
	original: string;
}

const anyOf = (words: string) =>
	new RegExp(`(?<![\\p{L}\\p{N}])(?:${words})(?![\\p{L}\\p{N}])`, "iu");
const onlyOneOf = (words: string) => new RegExp(`^(?:${words})$`, "iu");

/** Enough on their own to tell that a word is not part of the name. */
const LOUD = "mv|m/v|hd|hq|uhd|\\dk|\\d{3,4}p|lyrics";
const ADDED = `${LOUD}|official|officiel|officielle|oficial|ufficiale|video|vídeo|vidéo|videoclip|clip|audio|lyric|letra|paroles|visuali[sz]er|explicit|remaster|remastered|remasterisée?|upscaled|high quality|full song|full video`;
const VARIANT =
	"live|remix|mix|cover|acoustic|unplugged|instrumental|inst|karaoke|demo|edit|feat|ft|featuring|from|prod";

const IS_LOUD = onlyOneOf(LOUD);
const IS_ADDED_WORD = onlyOneOf(`${ADDED}|full|quality`);
const IS_FILLER = onlyOneOf(
	"music|song|high|with|special|performance|promotion",
);
const HAS_ADDED = anyOf(ADDED);
const HAS_VARIANT = anyOf(VARIANT);
const HAS_VERSION = anyOf("version|ver|size");

/** Round ones can hold another pair. */
const BRACKETS = "\\((?:[^()]|\\([^()]*\\))*\\)|\\[[^[\\]]*\\]|【[^【】]*】";
const ALL_BRACKETS = new RegExp(BRACKETS, "g");
const LAST_BRACKETS = new RegExp(`\\s*(${BRACKETS})$`);
const FIRST_BRACKETS = new RegExp(`^(${BRACKETS})\\s*`);
const LAST_GUEST = /\s((?:ft|feat|featuring)\.?\s[^()[\]]+)$/i;
const LAST_REMASTER = /\s+-\s+((?:\d{4}\s+)?remaster(?:ed)?(?:\s+\d{4})?)$/i;

const PIPE = /\s*\|\s*/;
const DASH = /\s+[-–—_]\s+/;
const LOOSE_DASH = /[-–—]\s+|\s+[-–—]/;
const SLASH = /\s*\/\s*/;
const COLON = /\s*:\s+/;
const EDGES = /^[\s\-–—_/|:]+|[\s\-–—_/|:]+$/g;

const TOPIC = / - Topic$/;
const VEVO = /VEVO$/i;
const NO_ARTIST = /^(?:various artists|release)$/i;
const LABEL = /^disney|(?:music|records)(?:fr|uk|us)?$/i;
/** What stands before the quotes is then a show, not an artist. */
const SHOW = /アニメ|映画|ドラマ|主題歌/;
/** 'Hunter X Hunter Opening 1 "Departure!" by Masatoshi Ono' */
const QUOTED_CREDIT =
	/^(?<before>[^"“”]*?)\s*["“](?<song>[^"“”]+)["”]\s+by\s+(?<artist>[^"“”]+?)(?:\s+(?:in|from)\s+["“](?<after>[^"“”]+)["”])?$/i;
/** "Clattanoia by OxT", after the name of the show. */
const CREDIT = /^["“]?(?<song>[^"“”]+?)["”]?\s+by\s+(?<artist>[^"“”]+)$/i;
/** "OP 1" says nothing without the name of the show. */
const OPENING = /^(?:official\s+)?(?:op|ed|opening|ending)\s*\d*$/i;

const EMOJI =
	/\p{Emoji_Presentation}|\p{Extended_Pictographic}\ufe0f|\p{RI}|[\ufe0f\u200d]/gu;
const LAST_HASHTAGS = /(?:\s+#\p{L}[^\s#]*)+\s*$/u;

/** Japanese keyboards have wide versions of "(", "A", "1"... */
const WIDE = /[\uff01-\uff5e]/g;
const toNarrow = (char: string) =>
	String.fromCharCode(char.charCodeAt(0) - 0xfee0);

/** For comparing names: no case, no accent, no space, no punctuation. */
export const squash = (text: string) =>
	text
		.normalize("NFKD")
		.replace(/[\u0300-\u036f]/g, "")
		.normalize("NFC")
		.toLowerCase()
		.replaceAll("&", "and")
		.replace(/[^\p{L}\p{N}]+/gu, "");

/** Some names have no letters at all: "!!!" */
export const nameKey = (name: string) => squash(name) || name;

const NOBODY = new Set(["variousartists", "multiinterpretes"]);

/** The same for two songs of one artist. Empty when nobody knows who it is. */
export const artistKey = (artist: string) => {
	const key = nameKey(artist);
	return NOBODY.has(key) ? "" : key;
};

const isNoise = (extra: string) =>
	HAS_ADDED.test(extra) && !HAS_VARIANT.test(extra);

const joinAll = (parts: string[]) => parts.filter(Boolean).join(" ");

/** Number of words at the end that are not part of the name, out of brackets. */
function countNoise(words: string[]) {
	let count = 0;
	let nbAdded = 0;
	let nbWords = 0;

	for (const word of words.toReversed()) {
		if (/^["“'‘「『]/.test(word)) break;
		const bare = word.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "");
		const isAdded = IS_ADDED_WORD.test(bare);
		if (bare && !isAdded && !IS_FILLER.test(bare)) break;
		count++;
		if (bare) nbWords++;
		if (isAdded) nbAdded++;
	}

	// "Video" alone can be the name of a song
	const isSure = nbWords > 1 || words.some((word) => IS_LOUD.test(word));
	return nbAdded > 0 && isSure ? count : 0;
}

const IS_BRACKETS = new RegExp(`^(?:${BRACKETS})$`);

const isAllNoise = (text: string) => {
	const words = text.split(/\s+/);
	return (
		countNoise(words) === words.length ||
		(IS_BRACKETS.test(text) && isNoise(text))
	);
};

/** Takes away what follows a name, without ever taking the name itself. */
export function peel(text: string) {
	const extras: string[] = [];
	let rest = text.trim();

	while (true) {
		const match =
			rest.match(LAST_BRACKETS) ??
			rest.match(LAST_GUEST) ??
			rest.match(LAST_REMASTER);
		if (match?.index) {
			extras.unshift(match[1]);
			rest = rest.slice(0, match.index).trim();
			continue;
		}

		const words = rest.split(/\s+/);
		const nbNoise = countNoise(words);
		if (!nbNoise || nbNoise === words.length) return { rest, extras };
		extras.unshift(words.slice(-nbNoise).join(" ").replace(EDGES, ""));
		rest = words.slice(0, -nbNoise).join(" ").replace(EDGES, "");
	}
}

/** Splits on a separator, but never inside brackets. */
function split(text: string, separator: RegExp) {
	const masked = text.replace(ALL_BRACKETS, (match) =>
		"\0".repeat(match.length),
	);
	const parts: string[] = [];
	let start = 0;

	for (const match of masked.matchAll(new RegExp(separator, "g"))) {
		parts.push(text.slice(start, match.index));
		start = match.index + match[0].length;
	}
	return [...parts, text.slice(start)].map((p) => p.trim()).filter(Boolean);
}

const withoutBrackets = (extra: string) => extra.slice(1, -1).trim();

const isNameInBrackets = (extra: string) =>
	IS_BRACKETS.test(extra) &&
	/\p{L}/u.test(extra) &&
	!HAS_ADDED.test(extra) &&
	!HAS_VARIANT.test(extra) &&
	!HAS_VERSION.test(extra) &&
	!SHOW.test(extra);

/** "ILLIT (아일릿)" and "IVE 아이브" say the same name twice. */
function readArtist(text: string) {
	const { rest, extras } = peel(text);
	const other = extras.find(
		(extra) => isNameInBrackets(extra) && isLatin(extra) !== isLatin(rest),
	);
	// "f(x)" is one name
	const isWhole = extras.some(
		(extra) => extra !== other && isNameInBrackets(extra),
	);
	const name = isWhole ? text : rest;
	const artist = other && !isLatin(rest) ? withoutBrackets(other) : name;

	// Several artists, not several alphabets
	if (/[×&,、+]|\sx\s/i.test(artist)) return artist;

	const words = artist.split(/\s+/);
	const latin = words.filter(isLatin);
	return latin.some((word) => /\p{L}/u.test(word)) ? latin.join(" ") : artist;
}

const unquote = (text: string) =>
	text.match(/^["“'‘「『｢]([^"“”「」『』｢｣]+)["”'’」』｣]$/)?.[1] ?? text;

/** "Trap Queen (Official Video) Prod. By Tony Fadd" ends at the brackets. */
function cutAtNoise(text: string) {
	for (const { 0: brackets, index } of text.matchAll(ALL_BRACKETS)) {
		if (index > 0 && isNoise(brackets)) {
			return [text.slice(0, index), text.slice(index)];
		}
	}
	return [text, ""];
}

/** For the sources that already know who the artist is. */
export function nameFrom(artist: string, text: string): SongName {
	const whole = peel(text);
	const [start, end] = cutAtNoise(whole.rest);
	const quoted = peel(start);
	const { rest, extras } = peel(unquote(quoted.rest));
	extras.push(...quoted.extras, ...whole.extras);
	let song = rest;
	let original = "";

	// "봄날 (Spring Day)" or "GANGNAM STYLE(강남스타일)"
	const other = extras.find(
		(extra) => isNameInBrackets(extra) && isLatin(extra) !== isLatin(song),
	);
	if (other) {
		const inBrackets = withoutBrackets(other);
		[song, original] = isLatin(song) ? [song, inBrackets] : [inBrackets, song];
	}

	const kept = extras.filter((extra) => extra !== other);
	return {
		artist: artist && readArtist(artist),
		song,
		note: joinAll(kept.filter((extra) => !isNoise(extra))),
		noise: joinAll([end, ...kept.filter(isNoise)]),
		original,
	};
}

/** "Muse Official" is Muse, "サカナクション sakanaction" has two names. */
function namesOf(channel: string) {
	const words = channel
		.replace(VEVO, "")
		.replace(anyOf("official|officiel|oficial|music|channel|videos|tv"), "")
		.split(/\s+/);
	return [words, words.filter(isLatin), words.filter((w) => !isLatin(w))]
		.map((group) => squash(group.join("")))
		.filter((name) => name.length > 1);
}

/** "DJKhaledVEVO" is DJ Khaled. */
function artistOfVevo(channel: string) {
	const name = channel.replace(VEVO, "");
	if (LABEL.test(name)) return "";
	return name
		.replace(/(\p{Ll})(\p{Lu})/gu, "$1 $2")
		.replace(/(\p{Lu})(\p{Lu}\p{Ll})/gu, "$1 $2");
}

/** "Muse Uprising" on the channel of Muse. */
function splitOnName(text: string, names: string[]) {
	const words = text.split(/\s+/);
	for (let i = 1; i < words.length; i++) {
		const [start, end] = [words.slice(0, i), words.slice(i)].map((w) =>
			w.join(" ").replace(EDGES, ""),
		);
		if (start && end && names.includes(squash(start))) return [start, end];
		if (start && end && names.includes(squash(end))) return [end, start];
	}
	return null;
}

/** The artist and the song of a title, with nothing cleaned up yet. */
function findParts(text: string, channel: string): [string, string, string?] {
	const names = namesOf(channel);
	const isChannel = (part: string) => names.includes(squash(peel(part).rest));

	// "【Ado】うっせぇわ"
	const [, tag = ""] = text.match(/^【([^【】]+)】/) ?? [];
	if (isChannel(tag)) return [tag, text.slice(tag.length + 2)];

	const inQuotes = text.match(/^([^「『｢]+)[「『｢](.+?)[」』｣](.*)$/);
	if (inQuotes && !SHOW.test(inQuotes[1])) {
		const [, before, song, after] = inQuotes;
		const artist = before.replace(EDGES, "");
		if (artist && split(artist, DASH).length === 1) {
			return [artist, song, after.trim()];
		}
	}

	const pieces = split(text, PIPE).filter((piece) => !isAllNoise(piece));
	// At the end of a long list, it is the label
	const artistPiece = pieces.find(
		(piece, i) => isChannel(piece) && (i === 0 || pieces.length === 2),
	);
	const songPiece = pieces.find((piece) => piece !== artistPiece);
	const dashed = pieces.find((piece) => split(piece, DASH).length > 1);
	if (!dashed && artistPiece && songPiece) return [artistPiece, songPiece];
	const credit = dashed
		? null
		: (pieces[0]?.match(QUOTED_CREDIT) ??
			pieces
				.slice(1)
				.map((piece) => piece.match(CREDIT))
				.find((match) => match));
	if (credit) {
		const { before = pieces[0], song, artist, after } = credit.groups ?? {};
		const show = peel(before || after || "").rest;
		return [peel(artist).rest, show ? `${song} (${show})` : song];
	}

	const main =
		dashed ?? pieces.find((piece) => !OPENING.test(piece)) ?? pieces[0] ?? text;

	const parts = split(main, DASH)
		.filter((part) => !isAllNoise(part))
		.filter((part, i, all) => i === 0 || squash(part) !== squash(all[i - 1]));
	if (parts.length === 2 && isChannel(parts[1]) && !isChannel(parts[0])) {
		return [parts[1], parts[0]];
	}
	if (parts.length > 1) {
		const [first, ...others] = parts;

		// "米津玄師 - 感電 Kenshi Yonezu - KANDEN"
		const again = isChannel(first) && splitOnName(others[0], names);
		if (again && others.length === 2) {
			const artist = isLatin(first) ? first : again[0];
			return [artist, `${again[1]} (${others[1]})`];
		}

		// "アイナ・ジ・エンド / 革命道中 - On The Way"
		const sides = split(first, SLASH);
		const artist = sides.find(isChannel);
		if (artist && sides.length === 2 && others.length === 1) {
			const song = sides[0] === artist ? sides[1] : sides[0];
			const { rest, extras } = peel(others[0]);
			return [artist, joinAll([`${song} (${rest})`, ...extras])];
		}

		return [first, others.join(" - ")];
	}

	const alone = parts[0] ?? main;
	const { rest, extras } = peel(alone);

	const quoted =
		rest.match(/^([^"“”]+?)\s+["“]([^"“”]+)["”]$/) ??
		rest.match(/^(.+?)\s+['‘](.+)['’]$/);
	if (quoted) {
		return [
			quoted[1].replace(EDGES, ""),
			joinAll([`“${quoted[2]}”`, ...extras]),
		];
	}

	for (const separator of [SLASH, COLON]) {
		const sides = split(alone, separator);
		const artist = sides.find(isChannel);
		if (artist && sides.length === 2) {
			return [artist, sides[0] === artist ? sides[1] : sides[0]];
		}
	}

	const loose = split(alone, LOOSE_DASH);
	if (loose.length === 2) return [loose[0], loose[1]];

	const named = splitOnName(rest, names);
	if (named) return [named[0], joinAll([named[1], ...extras])];

	return [VEVO.test(channel) ? artistOfVevo(channel) : "", alone];
}

/**
 * Reads a YouTube title, with the help of the name of its channel. The artist
 * is left empty rather than guessed.
 */
export function readTitle(title: string, channel = ""): SongName {
	let text = title
		.replace(WIDE, toNarrow)
		.replace(EMOJI, " ")
		.replace(LAST_HASHTAGS, "")
		.replace(/\s+/g, " ")
		.trim();
	const first = text.match(FIRST_BRACKETS);
	if (first && first[0].length < text.length && isNoise(first[1])) {
		text = text.slice(first[0].length);
	}

	if (TOPIC.test(channel)) {
		const artist = channel.replace(TOPIC, "");
		return nameFrom(NO_ARTIST.test(artist) ? "" : artist, text || title);
	}

	const [artist, song, after = ""] = findParts(text || title, channel);
	const name = nameFrom(artist, song);
	return after ? { ...name, noise: joinAll([name.noise, after]) } : name;
}
