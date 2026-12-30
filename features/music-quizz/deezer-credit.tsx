import Image from "next/image";

/** Deezer asks every app using its API to show its logo, black or white. */
const DeezerCredit = () => (
	<a
		href="https://www.deezer.com"
		target="_blank"
		rel="noopener"
		className="flex shrink-0 items-center gap-2 rounded-sm text-muted-foreground text-sm"
	>
		<span className="max-lg:sr-only">Music previews by</span>
		<Image
			src="/deezer-black.svg"
			alt="Deezer"
			width={92}
			height={26}
			className="h-auto w-20 sm:w-23 dark:hidden"
		/>
		<Image
			src="/deezer-white.svg"
			alt="Deezer"
			width={92}
			height={26}
			className="hidden h-auto w-20 sm:w-23 dark:block"
		/>
	</a>
);

export default DeezerCredit;
