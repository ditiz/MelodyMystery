const NOT_LATIN = /(?!\p{Script=Latin})[\p{Lu}\p{Ll}\p{Lt}\p{Lo}]/u;
const HAS_LATIN = /\p{Script=Latin}/u;

/** True when a player who only knows the Latin alphabet can read it. */
export const isLatin = (text: string) => !NOT_LATIN.test(text);

const pairs = (list: string) =>
	Object.fromEntries(list.split(" ").map((pair) => pair.split(":")));

const LETTERS: Record<string, string> = {
	...pairs(
		"а:a б:b в:v г:g д:d е:e ё:yo ж:zh з:z и:i й:y к:k л:l м:m н:n о:o п:p р:r с:s т:t у:u ф:f х:kh ц:ts ч:ch ш:sh щ:shch ъ: ы:y ь: э:e ю:yu я:ya і:i ї:yi є:ye ґ:g ў:u",
	),
	...pairs(
		"α:a β:v γ:g δ:d ε:e ζ:z η:i θ:th ι:i κ:k λ:l μ:m ν:n ξ:x ο:o π:p ρ:r σ:s ς:s τ:t υ:y φ:f χ:ch ψ:ps ω:o",
	),
	...pairs("ου:ou μπ:b γγ:ng"),
};

const stripAccents = (text: string) =>
	text.normalize("NFD").replace(/[\u0300-\u036f]/g, "");

function convertLetters(word: string) {
	const isUpper = word.length > 1 && word === word.toUpperCase();

	return word.replace(/[οΟ][υύΥΎ]|[μΜ][πΠ]|[γΓ][γΓ]|\p{L}/gu, (match) => {
		const lower = match.toLowerCase();
		const latin = LETTERS[lower] ?? LETTERS[stripAccents(lower)];
		if (latin === undefined) return match;
		if (isUpper) return latin.toUpperCase();
		return match[0] === lower[0]
			? latin
			: latin.charAt(0).toUpperCase() + latin.slice(1);
	});
}

const HANGUL_START = 0xac00;
const NB_VOWELS = 21;
const NB_FINALS = 28;
const SILENT = 11;
const L = 5;

const INITIALS = "g kk n d tt r m b pp s ss - j jj ch k t p h".split(" ");
const VOWELS =
	"a ae ya yae eo e yeo ye o wa wae oe yo u wo we wi yu eu ui i".split(" ");
const FINALS = "- k k k n n n t l k m l l l p l m p p t t ng t t k t p t".split(
	" ",
);
/** The same finals when the next syllable starts with a vowel. */
const LINKED =
	"- g kk gs n nj n d r lg lm lb ls lt lp r m b bs s ss ng j ch k t p -".split(
		" ",
	);
const FINAL_L = FINALS.indexOf("l");

/** Follows the official romanization, without its rarer sound changes. */
function convertHangul(word: string) {
	const syllables = [...word].map((char) => {
		const code = char.charCodeAt(0) - HANGUL_START;
		return {
			initial: Math.floor(code / (NB_VOWELS * NB_FINALS)),
			vowel: Math.floor(code / NB_FINALS) % NB_VOWELS,
			final: code % NB_FINALS,
		};
	});

	const latin = syllables
		.map(({ initial, vowel, final }, i) => {
			const previous = syllables[i - 1];
			const next = syllables[i + 1];
			const isDoubleL = initial === L && previous?.final === FINAL_L;
			const start = isDoubleL ? "l" : INITIALS[initial];
			const end = (next?.initial === SILENT ? LINKED : FINALS)[final];
			return start + VOWELS[vowel] + end;
		})
		.join("")
		.replaceAll("-", "");

	return latin.charAt(0).toUpperCase() + latin.slice(1);
}

/**
 * Converts Russian, Greek and Korean letter by letter. Japanese and Chinese
 * are left alone: their characters do not say how they are read. So are words
 * that already mix in Latin letters, like "KoЯn".
 */
export const toLatin = (text: string) =>
	text
		.normalize("NFC")
		.replace(/\S+/g, (word) =>
			HAS_LATIN.test(word)
				? word
				: word
						.replace(/[\uac00-\ud7a3]+/g, convertHangul)
						.replace(
							/[\p{Script=Cyrillic}\p{Script=Greek}]+/gu,
							convertLetters,
						),
		);
