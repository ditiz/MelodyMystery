import Image from "next/image";

/** Deezer asks every app using its API to show its logo, black or white. */
const DeezerCredit = () => (
	<a
		href="https://www.deezer.com"
		target="_blank"
		rel="noopener"
		className="mt-6 flex items-center gap-2 text-sm text-muted-foreground"
	>
		Music previews by
		<Image
			src="/deezer-black.svg"
			alt="Deezer"
			width={107}
			height={30}
			className="dark:hidden"
		/>
		<Image
			src="/deezer-white.svg"
			alt="Deezer"
			width={107}
			height={30}
			className="hidden dark:block"
		/>
	</a>
);

export default DeezerCredit;
