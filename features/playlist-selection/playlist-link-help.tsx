import {
	Popover,
	PopoverContent,
	PopoverTrigger,
} from "@/components/ui/popover";
import { type MusicSource, SOURCE_LABELS } from "@/lib/music-source";

const EXAMPLES: Record<MusicSource, { before: string; id: string }> = {
	youtube: {
		before: "youtube.com/playlist?list=",
		id: "PLG7EWwhWrY25Q7RiWjWB20aiyPszZMlk5",
	},
	deezer: { before: "deezer.com/playlist/", id: "1306931615" },
};

const PlaylistLinkHelp = ({ source }: { source: MusicSource }) => {
	const { before, id } = EXAMPLES[source];

	return (
		<Popover>
			<PopoverTrigger className="rounded-sm text-muted-foreground text-sm underline decoration-1 underline-offset-4 hover:text-foreground">
				Where do I find it?
			</PopoverTrigger>
			<PopoverContent align="end" className="w-80 text-sm leading-relaxed">
				<p>
					Open a {source === "youtube" ? "public or unlisted" : "public"}{" "}
					playlist on {SOURCE_LABELS[source]} and copy its link. It looks like
					this:
				</p>
				<p className="my-3 break-all rounded-lg bg-secondary px-3 py-2 font-mono text-xs leading-normal">
					{before}
					<strong>{id}</strong>
				</p>
				<p>The part in bold is the id. It works on its own too.</p>
				{source === "youtube" ? (
					<p className="mt-3 border-t pt-3">
						Is yours private? Set it to <strong>Unlisted</strong> on YouTube. It
						stays out of search, but anyone with the link can open it.
					</p>
				) : null}
			</PopoverContent>
		</Popover>
	);
};

export default PlaylistLinkHelp;
