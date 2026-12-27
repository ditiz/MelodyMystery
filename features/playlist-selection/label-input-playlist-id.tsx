import { CircleHelp } from "lucide-react";
import {
	Tooltip,
	TooltipContent,
	TooltipProvider,
	TooltipTrigger,
} from "@/components/ui/tooltip";
import { type MusicSource, SOURCE_LABELS } from "@/lib/music-source";

const EXAMPLES: Record<MusicSource, { link: string; before: string }> = {
	youtube: {
		link: "https://www.youtube.com/playlist?list=PLG7EWwhWrY25Q7RiWjWB20aiyPszZMlk5",
		before: "list=",
	},
	deezer: {
		link: "https://www.deezer.com/playlist/1306931615",
		before: "playlist/",
	},
};

const LabelInputPlaylistId = ({ source }: { source: MusicSource }) => {
	const { link, before } = EXAMPLES[source];

	return (
		<TooltipProvider>
			<Tooltip>
				<TooltipTrigger asChild>
					<label htmlFor="playlist-id" className="flex mb-2 gap-2">
						{SOURCE_LABELS[source]} playlist link or id
						<CircleHelp />
					</label>
				</TooltipTrigger>
				<TooltipContent>
					<h2>How to get a {SOURCE_LABELS[source]} playlist link</h2>
					<p>1. Open a public playlist on {SOURCE_LABELS[source]}.</p>
					<p>
						2. Copy its link, e.g., <code>{link}</code>
					</p>
					<p>
						3. Or only the id, the part after <code>{before}</code>:{" "}
						<strong>{link.split(before).at(-1)}</strong>
					</p>
				</TooltipContent>
			</Tooltip>
		</TooltipProvider>
	);
};

export default LabelInputPlaylistId;
