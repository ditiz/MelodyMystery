import { CircleQuestionMark } from "lucide-react";
import { Button } from "@/components/ui/button";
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
			<PopoverTrigger asChild>
				<Button
					variant="ghost"
					size="icon"
					className="text-muted-foreground"
					aria-label="How to play your own playlist"
				>
					<CircleQuestionMark />
				</Button>
			</PopoverTrigger>
			<PopoverContent
				align="end"
				collisionPadding={16}
				className="w-80 text-sm leading-relaxed"
			>
				<h2 className="headline mb-3 text-2xl">Play your own playlist</h2>
				<p>
					Open a {source === "youtube" ? "public or unlisted" : "public"}{" "}
					playlist on {SOURCE_LABELS[source]}, copy its link and paste it here.
					It looks like this:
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
